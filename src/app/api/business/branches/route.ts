import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { invalidateCachePrefix } from "@/lib/cache";
import {
  ConflictError,
  created,
  handleApiError,
  NotFoundError,
  ok,
} from "@/lib/api-response";

const createBranchSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  code: z.string().min(2).max(16).trim().toUpperCase(),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  address: z.string().max(250).optional(),
});

const patchBranchSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const branches = await db.branch.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "asc" },
    });
    return ok({ branches });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.BRANCHES_MANAGE);
    const input = createBranchSchema.parse(await req.json());

    const existingCode = await db.branch.findUnique({
      where: {
        organizationId_code: {
          organizationId: ctx.organizationId,
          code: input.code,
        },
      },
    });

    if (existingCode) {
      throw new ConflictError(`Branch code "${input.code}" already exists.`);
    }

    const branch = await db.branch.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        code: input.code,
        city: input.city ?? null,
        country: input.country ?? null,
        address: input.address ?? null,
      },
    });

    invalidateCachePrefix("public:available-businesses");
    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "BRANCH_CREATED",
      resourceType: "Branch",
      resourceId: branch.id,
    });

    return created({ branch });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.BRANCHES_MANAGE);
    const input = patchBranchSchema.parse(await req.json());

    const existing = await db.branch.findFirst({
      where: { id: input.id, organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("Branch not found");

    const branch = await db.branch.update({
      where: { id: existing.id },
      data: { isActive: input.isActive },
    });

    return ok({ branch });
  } catch (error) {
    return handleApiError(error);
  }
}
