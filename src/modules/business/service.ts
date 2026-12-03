import "server-only";
import { db, isDatabaseConfigured } from "@/lib/db";

export async function getBusinessOverview(organizationId: string) {
  if (!isDatabaseConfigured()) {
    return {
      totalComplaints: 0,
      openComplaints: 0,
      slaAtRiskOrBreached: 0,
      avgRating: 0,
      feedbackCount: 0,
      openPreventionPlans: 0,
      pendingApprovals: 0,
      branchBreakdown: [] as Array<{ label: string; value: number }>,
      trendSeries: [] as Array<{ label: string; value: number; secondary: number }>,
      recentComplaints: [] as Array<{
        id: string;
        ticketNumber: string;
        title: string;
        status: string;
        priority: string;
        branchName: string | null;
        createdAt: Date;
      }>,
    };
  }

  const now = new Date();
  const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);

  const [
    complaints,
    feedbackAgg,
    openPreventionPlans,
    pendingApprovals,
  ] = await Promise.all([
    db.complaint.findMany({
      where: { organizationId },
      include: {
        branch: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.feedback.aggregate({
      where: { organizationId },
      _avg: { rating: true },
      _count: { id: true },
    }),
    db.aiPreventionPlan.count({
      where: {
        organizationId,
        approvalStatus: { in: ["PENDING_APPROVAL", "APPROVED", "ACTIVE"] },
      },
    }),
    db.aiActionApproval.count({
      where: { organizationId, status: "PENDING" },
    }),
  ]);

  const openStatuses = new Set([
    "SUBMITTED",
    "TRIAGED",
    "IN_PROGRESS",
    "WAITING_CUSTOMER",
    "ESCALATED",
  ]);

  const openComplaints = complaints.filter((c) => openStatuses.has(c.status));
  const slaAtRiskOrBreached = openComplaints.filter(
    (c) =>
      c.slaBreached ||
      (c.slaResolutionDueAt !== null && c.slaResolutionDueAt <= inFourHours)
  ).length;

  const branchCounts = new Map<string, number>();
  const dateBuckets = new Map<string, { total: number; resolved: number }>();

  for (const c of complaints) {
    const bName = c.branch?.name ?? "Unassigned Branch";
    branchCounts.set(bName, (branchCounts.get(bName) ?? 0) + 1);

    const dayLabel = c.createdAt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const dEntry = dateBuckets.get(dayLabel) ?? { total: 0, resolved: 0 };
    dEntry.total += 1;
    if (c.status === "RESOLVED" || c.status === "CLOSED") dEntry.resolved += 1;
    dateBuckets.set(dayLabel, dEntry);
  }

  return {
    totalComplaints: complaints.length,
    openComplaints: openComplaints.length,
    slaAtRiskOrBreached,
    avgRating: Number((feedbackAgg._avg.rating ?? 0).toFixed(2)),
    feedbackCount: feedbackAgg._count.id,
    openPreventionPlans,
    pendingApprovals,
    branchBreakdown: Array.from(branchCounts.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    trendSeries: Array.from(dateBuckets.entries())
      .reverse()
      .map(([label, v]) => ({
        label,
        value: v.total,
        secondary: v.resolved,
      })),
    recentComplaints: complaints.slice(0, 6).map((c) => ({
      id: c.id,
      ticketNumber: c.ticketNumber,
      title: c.title,
      status: c.status,
      priority: c.priority,
      branchName: c.branch?.name ?? null,
      createdAt: c.createdAt,
    })),
  };
}

export async function getBusinessOrganizationSnapshot(organizationId: string) {
  const [organization, profile, branches, departments, members, roles] =
    await Promise.all([
      db.organization.findUniqueOrThrow({ where: { id: organizationId } }),
      db.businessProfile.findUnique({ where: { organizationId } }),
      db.branch.findMany({
        where: { organizationId },
        orderBy: { createdAt: "asc" },
      }),
      db.department.findMany({
        where: { organizationId },
        include: { branch: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      }),
      db.organizationMember.findMany({
        where: { organizationId },
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true } },
          role: { select: { id: true, code: true, name: true } },
          branch: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      db.role.findMany({
        where: { organizationId },
        include: {
          rolePermissions: { include: { permission: true } },
        },
        orderBy: { code: "asc" },
      }),
    ]);

  return {
    organization,
    profile,
    branches,
    departments,
    members,
    roles,
  };
}
