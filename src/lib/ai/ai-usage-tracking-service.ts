import "server-only";
import type { AiAgentType } from "@prisma/client";
import { db } from "@/lib/db";

const MODEL_PRICING_PER_1K_TOKENS: Record<
  string,
  { inputUsd: number; outputUsd: number }
> = {
  "gemini-2.5-flash": { inputUsd: 0.00015, outputUsd: 0.0006 },
  "gemini-2.5-pro": { inputUsd: 0.00125, outputUsd: 0.005 },
};

export function estimateGeminiCostUsd(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const rates =
    MODEL_PRICING_PER_1K_TOKENS[model] ??
    MODEL_PRICING_PER_1K_TOKENS["gemini-2.5-flash"];
  const cost =
    (promptTokens / 1000) * rates.inputUsd +
    (completionTokens / 1000) * rates.outputUsd;
  return Number(cost.toFixed(6));
}

export class AiUsageTrackingService {
  static async recordUsage(params: {
    organizationId?: string | null;
    userId?: string | null;
    agentType: AiAgentType;
    model: string;
    operation: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    success: boolean;
    errorCode?: string | null;
  }): Promise<void> {
    try {
      const estimatedCostUsd = estimateGeminiCostUsd(
        params.model,
        params.promptTokens,
        params.completionTokens
      );

      await db.aiModelUsage.create({
        data: {
          organizationId: params.organizationId ?? null,
          userId: params.userId ?? null,
          agentType: params.agentType,
          model: params.model,
          operation: params.operation,
          promptTokens: params.promptTokens,
          completionTokens: params.completionTokens,
          totalTokens: params.totalTokens,
          estimatedCostUsd,
          success: params.success,
          errorCode: params.errorCode ?? null,
        },
      });
    } catch (err) {
      console.error("Failed to track AI usage:", err);
    }
  }
}
