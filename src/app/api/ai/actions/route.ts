import { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-response";
import { BusinessAdminAgent } from "@/lib/ai/agents/business-admin-agent";
import { CustomerAgent } from "@/lib/ai/agents/customer-agent";
import { AiPermissionService } from "@/lib/ai/ai-permission-service";
import { AiExecutionService } from "@/lib/ai/ai-execution-service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ANALYZE_COMPLAINT"),
    complaintId: z.string().min(1),
  }),
  z.object({
    action: z.literal("CONFIRM_CUSTOMER_COMPLAINT"),
    organizationId: z.string().min(1),
    branchId: z.string().nullable().optional(),
    categoryId: z.string().nullable().optional(),
    title: z.string().min(5).max(160),
    description: z.string().min(15).max(4000),
    confirmedByCustomer: z.literal(true),
  }),
  z.object({
    action: z.literal("EXECUTE_TOOL"),
    agentType: z.enum(["BUSINESS_ADMIN"]),
    toolName: z.string().min(1),
    args: z.record(z.string(), z.unknown()),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const input = actionSchema.parse(await req.json());

    if (input.action === "ANALYZE_COMPLAINT") {
      const analysis = await BusinessAdminAgent.analyzeComplaint(
        input.complaintId
      );
      return ok({ analysis });
    }

    if (input.action === "CONFIRM_CUSTOMER_COMPLAINT") {
      const result = await CustomerAgent.confirmAndSubmitDraft({
        organizationId: input.organizationId,
        branchId: input.branchId,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        confirmedByCustomer: true,
      });
      return ok({ result });
    }

    const actor = await AiPermissionService.authorizeAgentCall(input.agentType);
    const result = await AiExecutionService.executeTool({
      actor,
      toolName: input.toolName,
      rawArgs: input.args,
    });
    return ok({ result });
  } catch (error) {
    return handleApiError(error);
  }
}
