import "server-only";
import type { AiAgentType, AiExecutionStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";

export class AiAuditService {
  static async logExecution(params: {
    organizationId?: string | null;
    userId?: string | null;
    agentType: AiAgentType;
    toolName: string;
    autonomyLevel: number;
    idempotencyKey: string;
    status: AiExecutionStatus;
    input?: Prisma.InputJsonValue;
    output?: Prisma.InputJsonValue;
    latencyMs?: number;
    errorMessage?: string | null;
  }): Promise<void> {
    try {
      await db.aiExecutionLog.upsert({
        where: { idempotencyKey: params.idempotencyKey },
        update: {},
        create: {
          organizationId: params.organizationId ?? null,
          userId: params.userId ?? null,
          agentType: params.agentType,
          toolName: params.toolName,
          autonomyLevel: params.autonomyLevel,
          idempotencyKey: params.idempotencyKey,
          status: params.status,
          inputJson: params.input ?? undefined,
          outputJson: params.output ?? undefined,
          latencyMs: params.latencyMs ?? null,
          errorMessage: params.errorMessage ?? null,
        },
      });

      await recordAuditLog({
        actorUserId: params.userId ?? null,
        organizationId: params.organizationId ?? null,
        action: `AI_EXECUTION_${params.status}`,
        resourceType: "AiExecutionLog",
        resourceId: params.toolName,
        metadata: {
          agentType: params.agentType,
          autonomyLevel: params.autonomyLevel,
          idempotencyKey: params.idempotencyKey,
        },
      });
    } catch (err) {
      console.error("Failed to write AI execution log:", err);
    }
  }
}
