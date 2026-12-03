import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/audit";
import { invalidateCachePrefix } from "@/lib/cache";
import { handleApiError, NotFoundError, ok } from "@/lib/api-response";

const updateBusinessSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const input = updateBusinessSchema.parse(await req.json());

    const org = await db.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundError("Business not found");

    const updatedOrg = await db.organization.update({
      where: { id },
      data: { status: input.status },
    });

    invalidateCachePrefix("auth:member:");
    invalidateCachePrefix("public:available-businesses");
    await recordAuditLog({
      actorUserId: admin.userId,
      organizationId: id,
      action: "SUPER_ADMIN_BUSINESS_UPDATED",
      resourceType: "Organization",
      resourceId: id,
      metadata: input,
    });

    return ok({ organization: updatedOrg });
  } catch (error) {
    return handleApiError(error);
  }
}
