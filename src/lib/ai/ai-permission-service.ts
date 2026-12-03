import "server-only";
import type { AiAgentType } from "@prisma/client";
import { db } from "@/lib/db";
import { cachedLookup } from "@/lib/cache";
import {
  requireBusinessMember,
  requireCustomer,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { ForbiddenError } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";

export interface AuthorizedAiActor {
  agentType: AiAgentType;
  userId: string;
  userName: string;
  organizationId: string | null;
  memberId: string | null;
  permissions: string[];
  modelName: string;
  autonomyLevel: number;
  autoClassify: boolean;
  autoRoute: boolean;
  autoDraftReply: boolean;
  customToneInstructions: string | null;
}

export class AiPermissionService {
  static async authorizeAgentCall(
    agentType: AiAgentType,
    organizationIdOverride?: string | null
  ): Promise<AuthorizedAiActor> {
    if (agentType === "SUPER_ADMIN") {
      const [admin, cfg] = await Promise.all([
        requireSuperAdmin(),
        cachedLookup("ai:cfg:SUPER_ADMIN:global", 30_000, () =>
          db.aiAgentConfig.findFirst({
            where: { organizationId: null, agentType: "SUPER_ADMIN" },
          })
        ),
      ]);
      assertRateLimit(`ai:super:${admin.userId}`, {
        windowMs: 60_000,
        maxRequests: 30,
      });

      return {
        agentType,
        userId: admin.userId,
        userName: admin.name,
        organizationId: null,
        memberId: null,
        permissions: ["PLATFORM_ALL"],
        modelName: cfg?.modelName ?? "gemini-2.5-flash",
        autonomyLevel: 1,
        autoClassify: true,
        autoRoute: false,
        autoDraftReply: false,
        customToneInstructions: cfg?.customToneInstructions ?? null,
      };
    }

    if (agentType === "BUSINESS_ADMIN") {
      const member = await requireBusinessMember(organizationIdOverride);
      assertRateLimit(`ai:biz:${member.organizationId}:${member.userId}`, {
        windowMs: 60_000,
        maxRequests: 40,
      });

      const cfg = await cachedLookup(
        `ai:cfg:BUSINESS_ADMIN:${member.organizationId}`,
        30_000,
        () =>
          db.aiAgentConfig.findFirst({
            where: { organizationId: member.organizationId, agentType: "BUSINESS_ADMIN" },
          })
      );
      if (cfg && !cfg.isEnabled) {
        throw new ForbiddenError("Business Admin AI Agent is disabled for this workspace.");
      }

      return {
        agentType,
        userId: member.userId,
        userName: member.name,
        organizationId: member.organizationId,
        memberId: member.memberId,
        permissions: member.permissions,
        modelName: cfg?.modelName ?? "gemini-2.5-flash",
        autonomyLevel: cfg?.autonomyLevel ?? 1,
        autoClassify: cfg?.autoClassify ?? true,
        autoRoute: cfg?.autoRoute ?? false,
        autoDraftReply: cfg?.autoDraftReply ?? true,
        customToneInstructions: cfg?.customToneInstructions ?? null,
      };
    }

    // CUSTOMER
    const [customer, cfg] = await Promise.all([
      requireCustomer(),
      cachedLookup("ai:cfg:CUSTOMER:global", 30_000, () =>
        db.aiAgentConfig.findFirst({
          where: { organizationId: null, agentType: "CUSTOMER" },
        })
      ),
    ]);
    assertRateLimit(`ai:cust:${customer.userId}`, {
      windowMs: 60_000,
      maxRequests: 25,
    });

    return {
      agentType: "CUSTOMER",
      userId: customer.userId,
      userName: customer.name,
      organizationId: organizationIdOverride ?? null,
      memberId: null,
      permissions: ["CUSTOMER_OWN_RECORDS"],
      modelName: cfg?.modelName ?? "gemini-2.5-flash",
      autonomyLevel: 1,
      autoClassify: true,
      autoRoute: false,
      autoDraftReply: false,
      customToneInstructions: cfg?.customToneInstructions ?? null,
    };
  }
}
