import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireComplaintInOrganization } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import {
  ForbiddenError,
  handleApiError,
  NotFoundError,
  ok,
} from "@/lib/api-response";

const patchComplaintSchema = z.object({
  status: z
    .enum([
      "SUBMITTED",
      "TRIAGED",
      "IN_PROGRESS",
      "WAITING_CUSTOMER",
      "ESCALATED",
      "RESOLVED",
      "CLOSED",
    ])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  branchId: z.string().nullable().optional(),
  departmentId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  assigneeMemberId: z.string().nullable().optional(),
  message: z.string().min(1).max(3000).trim().optional(),
  isInternalNote: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { complaint } = await requireComplaintInOrganization(
      id,
      PERMISSIONS.COMPLAINTS_VIEW
    );

    const full = await db.complaint.findUnique({
      where: { id: complaint.id },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        branch: true,
        department: true,
        category: true,
        assignments: {
          include: {
            member: {
              include: { user: { select: { id: true, name: true, email: true } } },
            },
          },
          orderBy: { assignedAt: "desc" },
        },
        updates: {
          include: {
            author: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        feedback: true,
        aiRecommendations: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return ok({ complaint: full });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { member, complaint } = await requireComplaintInOrganization(
      id,
      PERMISSIONS.COMPLAINTS_MANAGE
    );

    const input = patchComplaintSchema.parse(await req.json());

    if (
      input.assigneeMemberId !== undefined &&
      !member.permissions.includes(PERMISSIONS.COMPLAINTS_ASSIGN)
    ) {
      throw new ForbiddenError("Missing permission to assign complaints");
    }

    if (
      input.message &&
      !input.isInternalNote &&
      !member.permissions.includes(PERMISSIONS.COMPLAINTS_REPLY)
    ) {
      throw new ForbiddenError("Missing permission to send customer replies");
    }

    const [branchCheck, deptCheck, memberCheck] = await Promise.all([
      input.branchId
        ? db.branch.findFirst({
            where: { id: input.branchId, organizationId: member.organizationId },
            select: { id: true },
          })
        : Promise.resolve(true),
      input.departmentId
        ? db.department.findFirst({
            where: { id: input.departmentId, organizationId: member.organizationId },
            select: { id: true },
          })
        : Promise.resolve(true),
      input.assigneeMemberId
        ? db.organizationMember.findFirst({
            where: {
              id: input.assigneeMemberId,
              organizationId: member.organizationId,
              status: "ACTIVE",
            },
            select: { id: true },
          })
        : Promise.resolve(true),
    ]);

    if (input.branchId && !branchCheck) {
      throw new NotFoundError("Branch not found in organization");
    }
    if (input.departmentId && !deptCheck) {
      throw new NotFoundError("Department not found in organization");
    }
    if (input.assigneeMemberId && !memberCheck) {
      throw new NotFoundError("Assignee member not found or inactive");
    }

    const now = new Date();
    const nextStatus = input.status ?? complaint.status;

    const updated = await db.$transaction(
      async (tx) => {
        const ops: Array<Promise<unknown>> = [];

        const saveComplaintPromise = tx.complaint.update({
          where: { id: complaint.id },
          data: {
            status: nextStatus,
            priority: input.priority ?? complaint.priority,
            branchId:
              input.branchId !== undefined ? input.branchId : complaint.branchId,
            departmentId:
              input.departmentId !== undefined
                ? input.departmentId
                : complaint.departmentId,
            categoryId:
              input.categoryId !== undefined
                ? input.categoryId
                : complaint.categoryId,
            firstRespondedAt:
              !complaint.firstRespondedAt &&
              input.message &&
              !input.isInternalNote
                ? now
                : complaint.firstRespondedAt,
            resolvedAt:
              nextStatus === "RESOLVED" && !complaint.resolvedAt
                ? now
                : complaint.resolvedAt,
            closedAt:
              nextStatus === "CLOSED" && !complaint.closedAt
                ? now
                : complaint.closedAt,
          },
        });

        if (input.assigneeMemberId !== undefined) {
          await tx.complaintAssignment.updateMany({
            where: { complaintId: complaint.id, isActive: true },
            data: { isActive: false, unassignedAt: now },
          });
          if (input.assigneeMemberId) {
            ops.push(
              tx.complaintAssignment.create({
                data: {
                  complaintId: complaint.id,
                  memberId: input.assigneeMemberId,
                  assignedByUserId: member.memberId,
                  isActive: true,
                },
              })
            );
          }
        }

        if (input.message || (input.status && input.status !== complaint.status)) {
          ops.push(
            tx.complaintUpdate.create({
              data: {
                complaintId: complaint.id,
                authorUserId: member.userId,
                message:
                  input.message ??
                  `Status updated from ${complaint.status} to ${nextStatus}.`,
                isInternalNote: Boolean(input.isInternalNote),
                previousStatus: complaint.status,
                newStatus: nextStatus,
              },
            })
          );
        }

        if (
          (input.message && !input.isInternalNote) ||
          (input.status && input.status !== complaint.status)
        ) {
          ops.push(
            tx.notification.create({
              data: {
                userId: complaint.customerId,
                organizationId: member.organizationId,
                title: `Update on Ticket ${complaint.ticketNumber}`,
                message:
                  input.message && !input.isInternalNote
                    ? input.message.slice(0, 180)
                    : `Your complaint status is now ${nextStatus.replace(/_/g, " ")}.`,
                type: "COMPLAINT_UPDATE",
                linkUrl: `/customer/complaints/${complaint.id}`,
              },
            })
          );
        }

        const [savedComplaint] = await Promise.all([saveComplaintPromise, ...ops]);
        return savedComplaint;
      },
      { maxWait: 10_000, timeout: 20_000 }
    );

    await recordAuditLog({
      actorUserId: member.userId,
      organizationId: member.organizationId,
      action: "COMPLAINT_UPDATED",
      resourceType: "Complaint",
      resourceId: complaint.id,
      metadata: {
        status: nextStatus,
        priority: input.priority,
        assigned: Boolean(input.assigneeMemberId),
      },
    });

    return ok({ complaint: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
