import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, ok } from "@/lib/api-response";

const profileSchema = z.object({
  name: z.string().min(2).max(120).trim(),
  industry: z.string().min(2).max(80).trim(),
  description: z.string().max(1000).optional().nullable(),
  website: z.string().url().optional().or(z.literal("")).nullable(),
  supportEmail: z.string().email().optional().or(z.literal("")).nullable(),
  supportPhone: z.string().max(30).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  timezone: z.string().min(2).max(60).default("UTC"),
  publicSubmissionEnabled: z.boolean().default(true),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const [organization, profile] = await Promise.all([
      db.organization.findUnique({ where: { id: ctx.organizationId } }),
      db.businessProfile.findUnique({ where: { organizationId: ctx.organizationId } }),
    ]);
    return ok({ organization, profile });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_MANAGE);
    const input = profileSchema.parse(await req.json());

    const [organization, profile] = await db.$transaction([
      db.organization.update({
        where: { id: ctx.organizationId },
        data: {
          name: input.name,
          industry: input.industry,
        },
      }),
      db.businessProfile.upsert({
        where: { organizationId: ctx.organizationId },
        update: {
          description: input.description ?? null,
          website: input.website || null,
          supportEmail: input.supportEmail || null,
          supportPhone: input.supportPhone ?? null,
          address: input.address ?? null,
          timezone: input.timezone,
          publicSubmissionEnabled: input.publicSubmissionEnabled,
        },
        create: {
          organizationId: ctx.organizationId,
          description: input.description ?? null,
          website: input.website || null,
          supportEmail: input.supportEmail || null,
          supportPhone: input.supportPhone ?? null,
          address: input.address ?? null,
          timezone: input.timezone,
          publicSubmissionEnabled: input.publicSubmissionEnabled,
        },
      }),
    ]);

    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "BUSINESS_PROFILE_UPDATED",
      resourceType: "BusinessProfile",
      resourceId: profile.id,
    });

    return ok({ organization, profile });
  } catch (error) {
    return handleApiError(error);
  }
}
