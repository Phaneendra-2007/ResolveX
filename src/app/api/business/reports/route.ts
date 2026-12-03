import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.REPORTS_VIEW);

    const [complaints, feedback] = await Promise.all([
      db.complaint.findMany({
        where: { organizationId: ctx.organizationId },
        include: {
          branch: { select: { name: true } },
          department: { select: { name: true } },
          category: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.feedback.findMany({
        where: { organizationId: ctx.organizationId },
        select: { rating: true, npsScore: true, resolutionSatisfied: true },
      }),
    ]);

    const avgRating =
      feedback.length > 0
        ? Number(
            (
              feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
            ).toFixed(2)
          )
        : 0;

    return ok({
      generatedAt: new Date().toISOString(),
      organizationName: ctx.organizationName,
      totals: {
        complaints: complaints.length,
        resolved: complaints.filter(
          (c) => c.status === "RESOLVED" || c.status === "CLOSED"
        ).length,
        slaBreached: complaints.filter((c) => c.slaBreached).length,
        avgRating,
      },
      rows: complaints.map((c) => ({
        ticketNumber: c.ticketNumber,
        title: c.title,
        status: c.status,
        priority: c.priority,
        branch: c.branch?.name ?? "Unassigned",
        department: c.department?.name ?? "Unassigned",
        category: c.category?.name ?? "Uncategorized",
        createdAt: c.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
