import "server-only";
import { createHash } from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/api-response";
import { hasPermission, PERMISSIONS, type PermissionKey } from "@/lib/auth/permissions";
import { createCustomerComplaint } from "@/modules/customer/service";
import type { AuthorizedAiActor } from "./ai-permission-service";
import { AiToolRegistry } from "./ai-tool-registry";
import { AiAuditService } from "./ai-audit-service";
import { recordAuditLog } from "@/lib/audit";

export interface ToolExecutionResult {
  executed: boolean;
  requiresApproval: boolean;
  approvalId?: string;
  status: "SUCCESS" | "PENDING_APPROVAL" | "BLOCKED" | "DUPLICATE_SKIPPED";
  message: string;
  data?: unknown;
}

export class AiExecutionService {
  static buildIdempotencyKey(
    actorUserId: string,
    toolName: string,
    payload: unknown
  ): string {
    const raw = JSON.stringify({ actorUserId, toolName, payload });
    return createHash("sha256").update(raw).digest("hex").slice(0, 32);
  }

  static async executeTool(params: {
    actor: AuthorizedAiActor;
    toolName: string;
    rawArgs: Record<string, unknown>;
    idempotencyKey?: string;
  }): Promise<ToolExecutionResult> {
    const start = Date.now();
    const tool = AiToolRegistry.getTool(params.toolName);

    if (!tool || !tool.agentTypes.includes(params.actor.agentType)) {
      throw new ForbiddenError(`Tool "${params.toolName}" is not allowlisted for this agent.`);
    }

    const parsed = tool.inputSchema.parse(params.rawArgs);
    const idempotencyKey =
      params.idempotencyKey ??
      this.buildIdempotencyKey(params.actor.userId, tool.name, parsed);

    // Prevent duplicate execution
    const priorExecution = await db.aiExecutionLog.findUnique({
      where: { idempotencyKey },
    });
    if (priorExecution) {
      return {
        executed: false,
        requiresApproval: false,
        status: "DUPLICATE_SKIPPED",
        message: "Duplicate AI action prevented by idempotency lock.",
      };
    }

    // Check business permission if required
    if (
      params.actor.agentType === "BUSINESS_ADMIN" &&
      tool.requiredBusinessPermission &&
      !hasPermission(
        params.actor.permissions,
        tool.requiredBusinessPermission as PermissionKey
      )
    ) {
      await AiAuditService.logExecution({
        organizationId: params.actor.organizationId,
        userId: params.actor.userId,
        agentType: params.actor.agentType,
        toolName: tool.name,
        autonomyLevel: tool.autonomyLevel,
        idempotencyKey,
        status: "BLOCKED",
        errorMessage: `Missing permission ${tool.requiredBusinessPermission}`,
      });
      throw new ForbiddenError(
        `Missing required permission: ${tool.requiredBusinessPermission}`
      );
    }

    // LEVEL 3: Never execute directly; always queue for human Business Admin approval
    if (tool.autonomyLevel === 3) {
      if (!params.actor.organizationId) {
        throw new ForbiddenError("Organization scope required for Level-3 proposals.");
      }

      const approval = await db.aiActionApproval.create({
        data: {
          organizationId: params.actor.organizationId,
          complaintId:
            typeof parsed.complaintId === "string" ? parsed.complaintId : null,
          agentType: params.actor.agentType,
          actionType: tool.name,
          proposedPayloadJson: parsed as Prisma.InputJsonValue,
          rationale:
            typeof parsed.rationale === "string"
              ? parsed.rationale
              : tool.description,
          idempotencyKey,
          status: "PENDING",
        },
      });

      await AiAuditService.logExecution({
        organizationId: params.actor.organizationId,
        userId: params.actor.userId,
        agentType: params.actor.agentType,
        toolName: tool.name,
        autonomyLevel: 3,
        idempotencyKey,
        status: "SUCCESS",
        input: parsed as Prisma.InputJsonValue,
        output: { approvalId: approval.id, status: "PENDING_APPROVAL" },
        latencyMs: Date.now() - start,
      });

      return {
        executed: false,
        requiresApproval: true,
        approvalId: approval.id,
        status: "PENDING_APPROVAL",
        message:
          "Level-3 sensitive action queued for explicit Business Admin approval.",
        data: { approvalId: approval.id },
      };
    }

    // LEVEL 2: Check whether org allows Level-2 automation
    if (tool.autonomyLevel === 2 && params.actor.autonomyLevel < 2) {
      await AiAuditService.logExecution({
        organizationId: params.actor.organizationId,
        userId: params.actor.userId,
        agentType: params.actor.agentType,
        toolName: tool.name,
        autonomyLevel: 2,
        idempotencyKey,
        status: "BLOCKED",
        errorMessage: "Organization autonomyLevel is set to 1 (Advisory only).",
      });
      return {
        executed: false,
        requiresApproval: false,
        status: "BLOCKED",
        message:
          "Level-2 automation is disabled in your AI Agent settings. Returning recommendation only.",
      };
    }

    // Execute allowlisted Level 1 or Level 2 tool with strict tenant/customer ownership checks
    let outputData: unknown = null;

    if (tool.name === "record_complaint_analysis" && params.actor.organizationId) {
      const complaint = await db.complaint.findFirst({
        where: {
          id: parsed.complaintId as string,
          organizationId: params.actor.organizationId,
        },
      });
      if (!complaint) throw new NotFoundError("Complaint not found in organization");

      outputData = await db.complaint.update({
        where: { id: complaint.id },
        data: {
          aiSummary: parsed.summary as string,
          aiSentiment: parsed.sentiment as "POSITIVE" | "NEUTRAL" | "FRUSTRATED" | "ANGRY",
          aiUrgencyScore: parsed.urgencyScore as number,
          aiSuggestedCategory: (parsed.suggestedCategory as string) ?? null,
        },
      });
    } else if (tool.name === "auto_assign_complaint" && params.actor.organizationId) {
      const [complaint, targetMember] = await Promise.all([
        db.complaint.findFirst({
          where: {
            id: parsed.complaintId as string,
            organizationId: params.actor.organizationId,
          },
        }),
        db.organizationMember.findFirst({
          where: {
            id: parsed.memberId as string,
            organizationId: params.actor.organizationId,
            status: "ACTIVE",
          },
        }),
      ]);
      if (!complaint || !targetMember) {
        throw new NotFoundError("Complaint or assignee not found in organization");
      }

      await db.$transaction([
        db.complaintAssignment.updateMany({
          where: { complaintId: complaint.id, isActive: true },
          data: { isActive: false, unassignedAt: new Date() },
        }),
        db.complaintAssignment.create({
          data: {
            complaintId: complaint.id,
            memberId: targetMember.id,
            assignedByAi: true,
            reason: parsed.reason as string,
            isActive: true,
          },
        }),
      ]);
      outputData = { complaintId: complaint.id, assignedMemberId: targetMember.id };
    } else if (tool.name === "escalate_sla_risk" && params.actor.organizationId) {
      const complaint = await db.complaint.findFirst({
        where: {
          id: parsed.complaintId as string,
          organizationId: params.actor.organizationId,
        },
      });
      if (!complaint) throw new NotFoundError("Complaint not found in organization");

      outputData = await db.complaint.update({
        where: { id: complaint.id },
        data: { status: "ESCALATED" },
      });
      await db.complaintUpdate.create({
        data: {
          complaintId: complaint.id,
          authorUserId: params.actor.userId,
          message: `AI Level-2 SLA Escalation: ${parsed.reason as string}`,
          isInternalNote: true,
          previousStatus: complaint.status,
          newStatus: "ESCALATED",
        },
      });
    } else if (tool.name === "submit_confirmed_customer_complaint") {
      outputData = await createCustomerComplaint({
        customerId: params.actor.userId,
        organizationId: parsed.organizationId as string,
        branchId: (parsed.branchId as string | null) ?? null,
        categoryId: (parsed.categoryId as string | null) ?? null,
        title: parsed.title as string,
        description: parsed.description as string,
        channel: "AI_ASSISTANT",
        aiConfirmedByCustomer: true,
      });
    }

    await AiAuditService.logExecution({
      organizationId: params.actor.organizationId,
      userId: params.actor.userId,
      agentType: params.actor.agentType,
      toolName: tool.name,
      autonomyLevel: tool.autonomyLevel,
      idempotencyKey,
      status: "SUCCESS",
      input: parsed as Prisma.InputJsonValue,
      output: { ok: true },
      latencyMs: Date.now() - start,
    });

    return {
      executed: true,
      requiresApproval: false,
      status: "SUCCESS",
      message: `Executed ${tool.name} successfully.`,
      data: outputData,
    };
  }

  static async reviewApproval(params: {
    approvalId: string;
    organizationId: string;
    reviewerUserId: string;
    reviewerPermissions: string[];
    decision: "APPROVED" | "REJECTED";
    reviewNotes?: string;
  }) {
    if (!hasPermission(params.reviewerPermissions, PERMISSIONS.AI_APPROVALS_REVIEW)) {
      throw new ForbiddenError("Missing permission to review Level-3 AI actions.");
    }

    const approval = await db.aiActionApproval.findFirst({
      where: {
        id: params.approvalId,
        organizationId: params.organizationId,
      },
    });
    if (!approval) {
      throw new NotFoundError("Approval request not found in organization");
    }
    if (approval.status !== "PENDING") {
      return { alreadyReviewed: true, approval };
    }

    const updated = await db.aiActionApproval.update({
      where: { id: approval.id },
      data: {
        status: params.decision,
        reviewedById: params.reviewerUserId,
        reviewNotes: params.reviewNotes ?? null,
        reviewedAt: new Date(),
      },
    });

    if (params.decision === "APPROVED" && approval.complaintId) {
      await db.complaintUpdate.create({
        data: {
          complaintId: approval.complaintId,
          authorUserId: params.reviewerUserId,
          message: `Approved AI Level-3 action (${approval.actionType}): ${approval.rationale}`,
          isInternalNote: true,
        },
      });
    }

    await recordAuditLog({
      actorUserId: params.reviewerUserId,
      organizationId: params.organizationId,
      action: `AI_LEVEL3_${params.decision}`,
      resourceType: "AiActionApproval",
      resourceId: approval.id,
      metadata: { actionType: approval.actionType },
    });

    return { alreadyReviewed: false, approval: updated };
  }
}
