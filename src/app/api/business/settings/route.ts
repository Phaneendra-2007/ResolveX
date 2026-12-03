import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { invalidateCachePrefix } from "@/lib/cache";
import { handleApiError, ok } from "@/lib/api-response";

const settingsUpdateSchema = z.object({
  slaRules: z
    .array(
      z.object({
        id: z.string().optional(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
        firstResponseMinutes: z.number().int().min(5).max(10080),
        resolutionMinutes: z.number().int().min(15).max(43200),
        escalationThresholdPct: z.number().int().min(10).max(99).default(80),
      })
    )
    .optional(),
  newCategory: z
    .object({
      name: z.string().min(2).max(80).trim(),
      defaultPriority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
      defaultDepartmentId: z.string().nullable().optional(),
    })
    .optional(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const [slaConfigurations, categories, departments] = await Promise.all([
      db.slaConfiguration.findMany({
        where: { organizationId: ctx.organizationId },
        orderBy: { firstResponseMinutes: "asc" },
      }),
      db.complaintCategory.findMany({
        where: { organizationId: ctx.organizationId },
        include: { defaultDepartment: { select: { id: true, name: true } } },
        orderBy: { name: "asc" },
      }),
      db.department.findMany({
        where: { organizationId: ctx.organizationId, isActive: true },
      }),
    ]);

    return ok({ slaConfigurations, categories, departments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.SLA_MANAGE);
    const input = settingsUpdateSchema.parse(await req.json());

    if (input.slaRules) {
      await Promise.all(
        input.slaRules.map((rule) =>
          rule.id
            ? db.slaConfiguration.updateMany({
                where: { id: rule.id, organizationId: ctx.organizationId },
                data: {
                  firstResponseMinutes: rule.firstResponseMinutes,
                  resolutionMinutes: rule.resolutionMinutes,
                  escalationThresholdPct: rule.escalationThresholdPct,
                },
              })
            : db.slaConfiguration.create({
                data: {
                  organizationId: ctx.organizationId,
                  priority: rule.priority,
                  firstResponseMinutes: rule.firstResponseMinutes,
                  resolutionMinutes: rule.resolutionMinutes,
                  escalationThresholdPct: rule.escalationThresholdPct,
                },
              })
        )
      );
    }

    if (input.newCategory) {
      await db.complaintCategory.upsert({
        where: {
          organizationId_name: {
            organizationId: ctx.organizationId,
            name: input.newCategory.name,
          },
        },
        update: {
          defaultPriority: input.newCategory.defaultPriority,
          defaultDepartmentId: input.newCategory.defaultDepartmentId ?? null,
        },
        create: {
          organizationId: ctx.organizationId,
          name: input.newCategory.name,
          defaultPriority: input.newCategory.defaultPriority,
          defaultDepartmentId: input.newCategory.defaultDepartmentId ?? null,
        },
      });
    }

    invalidateCachePrefix("public:available-businesses");
    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "BUSINESS_SLA_OR_CATEGORY_UPDATED",
      resourceType: "SlaConfiguration",
    });

    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
