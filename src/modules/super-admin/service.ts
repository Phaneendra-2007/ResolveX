import "server-only";
import { db, isDatabaseConfigured } from "@/lib/db";

export async function getSuperAdminOverview() {
  if (!isDatabaseConfigured()) {
    return {
      dbConnected: false,
      kpis: {
        totalBusinesses: 0,
        activeBusinesses: 0,
        totalCustomers: 0,
        totalComplaints: 0,
        unresolvedComplaints: 0,
        avgCsat: 0,
        aiRequests30d: 0,
        aiEstimatedCostUsd30d: 0,
      },
      monthlyTrends: [] as Array<{ label: string; value: number; secondary: number }>,
      businessLeaderboard: [] as Array<{
        id: string;
        name: string;
        industry: string;
        status: string;
        totalComplaints: number;
        unresolvedRatePct: number;
        avgRating: number | null;
      }>,
    };
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    orgs,
    totalCustomers,
    complaints,
    feedbackAgg,
    aiUsageAgg,
    aiCostAgg,
  ] = await Promise.all([
    db.organization.findMany({
      include: {
        complaints: {
          select: { id: true, status: true, createdAt: true },
        },
        feedbackEntries: {
          select: { rating: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.customerProfile.count(),
    db.complaint.findMany({
      select: { id: true, status: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    db.feedback.aggregate({ _avg: { rating: true } }),
    db.aiModelUsage.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    db.aiModelUsage.aggregate({
      where: { createdAt: { gte: thirtyDaysAgo } },
      _sum: { estimatedCostUsd: true },
    }),
  ]);

  const unresolvedStatuses = new Set([
    "SUBMITTED",
    "TRIAGED",
    "IN_PROGRESS",
    "WAITING_CUSTOMER",
    "ESCALATED",
  ]);

  const totalComplaints = complaints.length;
  const unresolvedComplaints = complaints.filter((c) =>
    unresolvedStatuses.has(c.status)
  ).length;

  // Group complaints by month for chart
  const monthBuckets = new Map<string, { total: number; resolved: number }>();
  for (const c of complaints) {
    const label = c.createdAt.toLocaleString("en-US", { month: "short" });
    const entry = monthBuckets.get(label) ?? { total: 0, resolved: 0 };
    entry.total += 1;
    if (c.status === "RESOLVED" || c.status === "CLOSED") {
      entry.resolved += 1;
    }
    monthBuckets.set(label, entry);
  }

  const monthlyTrends = Array.from(monthBuckets.entries()).map(([label, v]) => ({
    label,
    value: v.total,
    secondary: v.resolved,
  }));

  const businessLeaderboard = orgs.map((org) => {
    const total = org.complaints.length;
    const unresolved = org.complaints.filter((c) =>
      unresolvedStatuses.has(c.status)
    ).length;
    const ratings = org.feedbackEntries.map((f) => f.rating);
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2))
        : null;

    return {
      id: org.id,
      name: org.name,
      industry: org.industry,
      status: org.status,
      totalComplaints: total,
      unresolvedRatePct: total > 0 ? Math.round((unresolved / total) * 100) : 0,
      avgRating,
    };
  });

  return {
    dbConnected: true,
    kpis: {
      totalBusinesses: orgs.length,
      activeBusinesses: orgs.filter((o) => o.status === "ACTIVE").length,
      totalCustomers,
      totalComplaints,
      unresolvedComplaints,
      avgCsat: Number((feedbackAgg._avg.rating ?? 0).toFixed(2)),
      aiRequests30d: aiUsageAgg,
      aiEstimatedCostUsd30d: Number(
        (aiCostAgg._sum.estimatedCostUsd ?? 0).toFixed(4)
      ),
    },
    monthlyTrends,
    businessLeaderboard,
  };
}

export async function getSuperAdminAiTelemetry() {
  const [recentUsage, byAgent, byOrg, recentErrors] = await Promise.all([
    db.aiModelUsage.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: {
        organization: { select: { name: true } },
      },
    }),
    db.aiModelUsage.groupBy({
      by: ["agentType"],
      _count: { id: true },
      _sum: { totalTokens: true, estimatedCostUsd: true },
    }),
    db.aiModelUsage.groupBy({
      by: ["organizationId"],
      _count: { id: true },
      _sum: { totalTokens: true, estimatedCostUsd: true },
    }),
    db.aiExecutionLog.findMany({
      where: { status: { in: ["FAILED", "BLOCKED"] } },
      take: 20,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const orgIds = byOrg
    .map((o) => o.organizationId)
    .filter((id): id is string => Boolean(id));
  const orgNames = await db.organization.findMany({
    where: { id: { in: orgIds } },
    select: { id: true, name: true },
  });
  const orgNameMap = new Map(orgNames.map((o) => [o.id, o.name]));

  return {
    recentUsage,
    byAgent: byAgent.map((a) => ({
      agentType: a.agentType,
      requests: a._count.id,
      tokens: a._sum.totalTokens ?? 0,
      costUsd: Number((a._sum.estimatedCostUsd ?? 0).toFixed(4)),
    })),
    byOrg: byOrg.map((o) => ({
      organizationName: o.organizationId
        ? orgNameMap.get(o.organizationId) ?? "Unknown Org"
        : "Platform / Super Admin",
      requests: o._count.id,
      tokens: o._sum.totalTokens ?? 0,
      costUsd: Number((o._sum.estimatedCostUsd ?? 0).toFixed(4)),
    })),
    recentErrors,
  };
}

export async function getSuperAdminSystemHealth() {
  let dbReachable = false;
  let dbLatencyMs: number | null = null;
  let failedAiCount = 0;

  if (isDatabaseConfigured()) {
    const start = Date.now();
    try {
      await db.$queryRaw`SELECT 1`;
      dbReachable = true;
      dbLatencyMs = Date.now() - start;
      failedAiCount = await db.aiExecutionLog.count({
        where: { status: { in: ["FAILED", "BLOCKED"] } },
      });
    } catch {
      dbReachable = false;
    }
  }

  return {
    dbConfigured: isDatabaseConfigured(),
    dbReachable,
    dbLatencyMs,
    failedAiCount,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_DEFAULT_MODEL ?? "gemini-2.5-flash",
    authConfigured: Boolean(process.env.AUTH_SECRET?.trim()),
  };
}
