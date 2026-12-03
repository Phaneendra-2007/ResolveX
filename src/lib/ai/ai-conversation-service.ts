import "server-only";
import type { AiAgentType, Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export class AiConversationService {
  static async getOrCreateConversation(params: {
    conversationId?: string | null;
    agentType: AiAgentType;
    userId: string;
    organizationId?: string | null;
    complaintId?: string | null;
    title?: string;
  }) {
    if (params.conversationId) {
      const existing = await db.aiConversation.findFirst({
        where: {
          id: params.conversationId,
          userId: params.userId,
          agentType: params.agentType,
        },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            take: 20,
          },
        },
      });
      if (existing) return existing;
    }

    return db.aiConversation.create({
      data: {
        agentType: params.agentType,
        userId: params.userId,
        organizationId: params.organizationId ?? null,
        complaintId: params.complaintId ?? null,
        title: params.title ?? `${params.agentType} Session`,
      },
      include: {
        messages: true,
      },
    });
  }

  static async appendMessage(params: {
    conversationId: string;
    role: "USER" | "ASSISTANT" | "SYSTEM" | "TOOL";
    content: string;
    structuredPayload?: Prisma.InputJsonValue;
    toolCalls?: Prisma.InputJsonValue;
  }) {
    return db.aiMessage.create({
      data: {
        conversationId: params.conversationId,
        role: params.role,
        content: params.content,
        structuredPayloadJson: params.structuredPayload ?? undefined,
        toolCallsJson: params.toolCalls ?? undefined,
      },
    });
  }

  static async listRecentConversations(params: {
    userId: string;
    agentType: AiAgentType;
    organizationId?: string | null;
  }) {
    return db.aiConversation.findMany({
      where: {
        userId: params.userId,
        agentType: params.agentType,
        ...(params.organizationId ? { organizationId: params.organizationId } : {}),
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 30,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });
  }
}
