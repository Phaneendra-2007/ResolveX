import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleApiError, ok } from "@/lib/api-response";
import { updatePreventionTask } from "@/modules/prevention/service";

const taskPatchSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "DONE"]).optional(),
  assigneeMemberId: z.string().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requirePermission(PERMISSIONS.PREVENTION_TASKS_MANAGE);
    const { id } = await context.params;
    const input = taskPatchSchema.parse(await req.json());

    const task = await updatePreventionTask({
      taskId: id,
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      status: input.status,
      assigneeMemberId: input.assigneeMemberId,
    });

    return ok({ task });
  } catch (error) {
    return handleApiError(error);
  }
}
