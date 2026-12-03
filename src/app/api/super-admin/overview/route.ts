import { requireSuperAdmin } from "@/lib/auth/guards";
import { ok, handleApiError } from "@/lib/api-response";
import { getSuperAdminOverview } from "@/modules/super-admin/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const overview = await getSuperAdminOverview();
    return ok(overview);
  } catch (error) {
    return handleApiError(error);
  }
}
