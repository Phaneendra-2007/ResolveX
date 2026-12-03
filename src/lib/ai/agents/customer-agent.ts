import "server-only";
import { AiAgentOrchestrator } from "@/lib/ai/ai-agent-orchestrator";
import { AiPermissionService } from "@/lib/ai/ai-permission-service";
import { AiExecutionService } from "@/lib/ai/ai-execution-service";

export class CustomerAgent {
  static async ask(params: {
    message: string;
    conversationId?: string | null;
    complaintId?: string | null;
  }) {
    return AiAgentOrchestrator.runChat({
      agentType: "CUSTOMER",
      message: params.message,
      conversationId: params.conversationId,
      complaintId: params.complaintId,
    });
  }

  static async confirmAndSubmitDraft(params: {
    organizationId: string;
    branchId?: string | null;
    categoryId?: string | null;
    title: string;
    description: string;
    confirmedByCustomer: true;
  }) {
    const actor = await AiPermissionService.authorizeAgentCall(
      "CUSTOMER",
      params.organizationId
    );
    return AiExecutionService.executeTool({
      actor,
      toolName: "submit_confirmed_customer_complaint",
      rawArgs: params,
      idempotencyKey: AiExecutionService.buildIdempotencyKey(
        actor.userId,
        "submit_confirmed_customer_complaint",
        params
      ),
    });
  }
}
