import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { ConflictError, created, handleApiError, NotFoundError, ok } from "@/lib/api-response";

const createDeptSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  description: z.string().max(300).optional(),
  branchId: z.string().optional().nullable(),
});

const patchDeptSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const departments = await db.department.findMany({
      where: { organizationId: ctx.organizationId },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    });
    return ok({ departments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE);
    const input = createDeptSchema.parse(await req.json());

    if (input.branchId) {
      const branch = await db.branch.findFirst({
        where: { id: input.branchId, organizationId: ctx.organizationId },
      });
      if (!branch) throw new NotFoundError("Selected branch not found in organization");
    }

    const existing = await db.department.findUnique({
      where: {
        organizationId_name: {
          organizationId: ctx.organizationId,
          name: input.name,
        },
      },
    });
    if (existing) {
      throw new ConflictError(`Department "${input.name}" already exists.`);
    }

    const department = await db.department.create({
      data: {
        organizationId: ctx.organizationId,
        branchId: input.branchId ?? null,
        name: input.name,
        description: input.description ?? null,
      },
      include: { branch: { select: { id: true, name: true } } },
    });

    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "DEPARTMENT_CREATED",
      resourceType: "Department",
      resourceId: department.id,
    });

    return created({ department });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE);
    const input = patchDeptSchema.parse(await req.json());

    const existing = await db.department.findFirst({
      where: { id: input.id, organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("Department not found");

    const department = await db.department.update({
      where: { id: existing.id },
      data: { isActive: input.isActive },
    });

    return ok({ department });
  } catch (error) {
    return handleApiError(error);
  }
}
