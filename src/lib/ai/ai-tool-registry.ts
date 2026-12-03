import "server-only";
import { z } from "zod";
import type { AiAgentType } from "@prisma/client";
import { PERMISSIONS } from "@/lib/auth/permissions";

export interface AiToolDefinition {
  name: string;
  agentTypes: AiAgentType[];
  autonomyLevel: 1 | 2 | 3;
  requiredBusinessPermission?: string;
  description: string;
  inputSchema: z.ZodType<Record<string, unknown>>;
}

export const AI_TOOL_REGISTRY: Record<string, AiToolDefinition> = {
  // LEVEL 1: Automatic analysis, classification, insights, drafting
  record_complaint_analysis: {
    name: "record_complaint_analysis",
    agentTypes: ["BUSINESS_ADMIN"],
    autonomyLevel: 1,
    requiredBusinessPermission: PERMISSIONS.COMPLAINTS_VIEW,
    description: "Store AI classification, sentiment, urgency score, and summary on a complaint.",
    inputSchema: z.object({
      complaintId: z.string().min(1),
      summary: z.string().min(5).max(500),
      sentiment: z.enum(["POSITIVE", "NEUTRAL", "FRUSTRATED", "ANGRY"]),
      urgencyScore: z.number().int().min(1).max(100),
      suggestedCategory: z.string().max(80).optional(),
    }),
  },

  // LEVEL 2: Configurable automation (assign, escalate, internal prevention task)
  auto_assign_complaint: {
    name: "auto_assign_complaint",
    agentTypes: ["BUSINESS_ADMIN"],
    autonomyLevel: 2,
    requiredBusinessPermission: PERMISSIONS.COMPLAINTS_ASSIGN,
    description: "Assign a complaint to an authorized operational team member.",
    inputSchema: z.object({
      complaintId: z.string().min(1),
      memberId: z.string().min(1),
      reason: z.string().min(3).max(300),
    }),
  },

  escalate_sla_risk: {
    name: "escalate_sla_risk",
    agentTypes: ["BUSINESS_ADMIN"],
    autonomyLevel: 2,
    requiredBusinessPermission: PERMISSIONS.COMPLAINTS_MANAGE,
    description: "Escalate a complaint at high SLA breach risk and notify assignees.",
    inputSchema: z.object({
      complaintId: z.string().min(1),
      reason: z.string().min(5).max(300),
    }),
  },

  // LEVEL 3: Mandatory Human Approval (refunds, compensation, deletions, permission changes)
  propose_refund_or_compensation: {
    name: "propose_refund_or_compensation",
    agentTypes: ["BUSINESS_ADMIN"],
    autonomyLevel: 3,
    requiredBusinessPermission: PERMISSIONS.AI_APPROVALS_REVIEW,
    description: "Propose a refund or compensation credit requiring Business Admin approval.",
    inputSchema: z.object({
      complaintId: z.string().min(1),
      amountUsd: z.number().positive().max(10000),
      rationale: z.string().min(10).max(500),
    }),
  },

  propose_sensitive_account_action: {
    name: "propose_sensitive_account_action",
    agentTypes: ["BUSINESS_ADMIN"],
    autonomyLevel: 3,
    requiredBusinessPermission: PERMISSIONS.AI_APPROVALS_REVIEW,
    description: "Propose account suspension, permission modification, or record deletion requiring human sign-off.",
    inputSchema: z.object({
      actionType: z.enum(["PERMISSION_CHANGE", "ACCOUNT_SUSPENSION", "RECORD_DELETION"]),
      targetId: z.string().min(1),
      rationale: z.string().min(10).max(500),
    }),
  },

  // CUSTOMER: Confirmed complaint submission only
  submit_confirmed_customer_complaint: {
    name: "submit_confirmed_customer_complaint",
    agentTypes: ["CUSTOMER"],
    autonomyLevel: 1,
    description: "Submit a customer complaint ONLY after explicit customer confirmation.",
    inputSchema: z.object({
      organizationId: z.string().min(1),
      branchId: z.string().nullable().optional(),
      categoryId: z.string().nullable().optional(),
      title: z.string().min(5).max(160),
      description: z.string().min(15).max(4000),
      confirmedByCustomer: z.literal(true),
    }),
  },
};

export class AiToolRegistry {
  static getTool(name: string): AiToolDefinition | null {
    return AI_TOOL_REGISTRY[name] ?? null;
  }

  static listForAgent(agentType: AiAgentType): AiToolDefinition[] {
    return Object.values(AI_TOOL_REGISTRY).filter((t) =>
      t.agentTypes.includes(agentType)
    );
  }
}
