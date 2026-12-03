import { requireSuperAdmin } from "@/lib/auth/guards";
import { ok, handleApiError } from "@/lib/api-response";
import { getSuperAdminOverview, getSuperAdminAiTelemetry } from "@/modules/super-admin/service";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const admin = await requireSuperAdmin();
    const [overview, aiTelemetry] = await Promise.all([
      getSuperAdminOverview(),
      getSuperAdminAiTelemetry(),
    ]);

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "SUPER_ADMIN_REPORT_GENERATED",
      resourceType: "PlatformReport",
    });

    return ok({
      generatedAt: new Date().toISOString(),
      overview,
      aiSummary: {
        byAgent: aiTelemetry.byAgent,
        byOrg: aiTelemetry.byOrg,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
