import { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-response";
import { AiPermissionService } from "@/lib/ai/ai-permission-service";
import { AiConversationService } from "@/lib/ai/ai-conversation-service";
import { SuperAdminAgent } from "@/lib/ai/agents/super-admin-agent";
import { BusinessAdminAgent } from "@/lib/ai/agents/business-admin-agent";
import { CustomerAgent } from "@/lib/ai/agents/customer-agent";

const chatSchema = z.object({
  agentType: z.enum(["SUPER_ADMIN", "BUSINESS_ADMIN", "CUSTOMER"]),
  message: z.string().min(1).max(3000).trim(),
  conversationId: z.string().nullable().optional(),
  complaintId: z.string().nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const agentType = z
      .enum(["SUPER_ADMIN", "BUSINESS_ADMIN", "CUSTOMER"])
      .parse(searchParams.get("agentType"));

    const actor = await AiPermissionService.authorizeAgentCall(agentType);
    const conversations = await AiConversationService.listRecentConversations({
      userId: actor.userId,
      agentType,
      organizationId: actor.organizationId,
    });

    return ok({ conversations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const input = chatSchema.parse(await req.json());

    if (input.agentType === "SUPER_ADMIN") {
      const result = await SuperAdminAgent.ask({
        message: input.message,
        conversationId: input.conversationId,
      });
      return ok(result);
    }

    if (input.agentType === "BUSINESS_ADMIN") {
      const result = await BusinessAdminAgent.ask({
        message: input.message,
        conversationId: input.conversationId,
        complaintId: input.complaintId,
      });
      return ok(result);
    }

    const result = await CustomerAgent.ask({
      message: input.message,
      conversationId: input.conversationId,
      complaintId: input.complaintId,
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
