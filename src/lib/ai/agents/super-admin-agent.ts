import "server-only";
import { AiAgentOrchestrator } from "@/lib/ai/ai-agent-orchestrator";

export class SuperAdminAgent {
  static async ask(params: { message: string; conversationId?: string | null }) {
    return AiAgentOrchestrator.runChat({
      agentType: "SUPER_ADMIN",
      message: params.message,
      conversationId: params.conversationId,
    });
  }
}
