import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { created, handleApiError } from "@/lib/api-response";
import { runPreventionPatternAnalysis } from "@/modules/prevention/service";

export async function POST() {
  try {
    const ctx = await requirePermission(PERMISSIONS.PREVENTION_VIEW);
    const result = await runPreventionPatternAnalysis({
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
    });
    return created(result);
  } catch (error) {
    return handleApiError(error);
  }
}
