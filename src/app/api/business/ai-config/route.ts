import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { invalidateCachePrefix } from "@/lib/cache";
import { handleApiError, ok } from "@/lib/api-response";

const aiConfigSchema = z.object({
  autonomyLevel: z.number().int().min(1).max(2), // Level 3 is always enforced per-tool for sensitive ops
  autoClassify: z.boolean(),
  autoRoute: z.boolean(),
  autoDraftReply: z.boolean(),
  customToneInstructions: z.string().max(600).nullable().optional(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const config = await db.aiAgentConfig.findFirst({
      where: { organizationId: ctx.organizationId, agentType: "BUSINESS_ADMIN" },
    });
    return ok({ config });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.AI_CONFIG_MANAGE);
    const input = aiConfigSchema.parse(await req.json());

    const existing = await db.aiAgentConfig.findFirst({
      where: { organizationId: ctx.organizationId, agentType: "BUSINESS_ADMIN" },
    });

    const config = existing
      ? await db.aiAgentConfig.update({
          where: { id: existing.id },
          data: {
            autonomyLevel: input.autonomyLevel,
            autoClassify: input.autoClassify,
            autoRoute: input.autoRoute,
            autoDraftReply: input.autoDraftReply,
            customToneInstructions: input.customToneInstructions ?? null,
          },
        })
      : await db.aiAgentConfig.create({
          data: {
            organizationId: ctx.organizationId,
            agentType: "BUSINESS_ADMIN",
            autonomyLevel: input.autonomyLevel,
            autoClassify: input.autoClassify,
            autoRoute: input.autoRoute,
            autoDraftReply: input.autoDraftReply,
            customToneInstructions: input.customToneInstructions ?? null,
          },
        });

    invalidateCachePrefix(`ai:cfg:BUSINESS_ADMIN:${ctx.organizationId}`);
    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "BUSINESS_AI_CONFIG_UPDATED",
      resourceType: "AiAgentConfig",
      resourceId: config.id,
      metadata: { autonomyLevel: input.autonomyLevel },
    });

    return ok({ config });
  } catch (error) {
    return handleApiError(error);
  }
}
