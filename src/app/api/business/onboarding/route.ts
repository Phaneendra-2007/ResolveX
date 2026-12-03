import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, ok } from "@/lib/api-response";

const onboardingSchema = z.object({
  supportEmail: z.string().email(),
  timezone: z.string().min(2).max(60),
  branchName: z.string().min(2).max(80).trim(),
  branchCode: z.string().min(2).max(16).trim().toUpperCase(),
  branchCity: z.string().max(80).optional(),
  departmentName: z.string().min(2).max(80).trim().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_MANAGE);
    const input = onboardingSchema.parse(await req.json());

    await db.$transaction(
      async (tx) => {
        const [, branch] = await Promise.all([
          tx.businessProfile.upsert({
            where: { organizationId: ctx.organizationId },
            update: {
              supportEmail: input.supportEmail,
              timezone: input.timezone,
            },
            create: {
              organizationId: ctx.organizationId,
              supportEmail: input.supportEmail,
              timezone: input.timezone,
            },
          }),
          tx.branch.upsert({
            where: {
              organizationId_code: {
                organizationId: ctx.organizationId,
                code: input.branchCode,
              },
            },
            update: {
              name: input.branchName,
              city: input.branchCity ?? null,
            },
            create: {
              organizationId: ctx.organizationId,
              name: input.branchName,
              code: input.branchCode,
              city: input.branchCity ?? null,
            },
          }),
          tx.organization.update({
            where: { id: ctx.organizationId },
            data: { onboardingCompleted: true },
          }),
        ]);

        if (input.departmentName) {
          await tx.department.upsert({
            where: {
              organizationId_name: {
                organizationId: ctx.organizationId,
                name: input.departmentName,
              },
            },
            update: { branchId: branch.id },
            create: {
              organizationId: ctx.organizationId,
              branchId: branch.id,
              name: input.departmentName,
            },
          });
        }
      },
      { maxWait: 15_000, timeout: 30_000 }
    );

    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "BUSINESS_ONBOARDING_COMPLETED",
      resourceType: "Organization",
      resourceId: ctx.organizationId,
    });

    return ok({ completed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
