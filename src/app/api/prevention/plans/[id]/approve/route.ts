import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleApiError, ok } from "@/lib/api-response";
import { approvePreventionPlan } from "@/modules/prevention/service";

const approveSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requirePermission(PERMISSIONS.PREVENTION_APPROVE);
    const { id } = await context.params;
    const input = approveSchema.parse(await req.json());

    const plan = await approvePreventionPlan({
      planId: id,
      organizationId: ctx.organizationId,
      reviewerUserId: ctx.userId,
      decision: input.decision,
    });

    return ok({ plan });
  } catch (error) {
    return handleApiError(error);
  }
}
