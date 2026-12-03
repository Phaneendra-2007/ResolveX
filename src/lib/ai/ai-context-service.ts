import "server-only";
import { db } from "@/lib/db";
import { getSuperAdminOverview, getSuperAdminAiTelemetry } from "@/modules/super-admin/service";
import type { AuthorizedAiActor } from "./ai-permission-service";

export class AiContextService {
  static async buildContext(
    actor: AuthorizedAiActor,
    options?: { complaintId?: string | null }
  ): Promise<Record<string, unknown>> {
    if (actor.agentType === "SUPER_ADMIN") {
      // Strictly aggregated metrics — no private customer PII
      const [overview, aiTelemetry] = await Promise.all([
        getSuperAdminOverview(),
        getSuperAdminAiTelemetry(),
      ]);
      return {
        scope: "PLATFORM_AGGREGATES_ONLY",
        kpis: overview.kpis,
        monthlyTrends: overview.monthlyTrends,
        businessLeaderboard: overview.businessLeaderboard,
        aiByAgent: aiTelemetry.byAgent,
        aiByOrg: aiTelemetry.byOrg,
      };
    }

    if (actor.agentType === "BUSINESS_ADMIN" && actor.organizationId) {
      const orgId = actor.organizationId;
      const [org, branches, departments, members, complaints, feedbackAgg, reports] =
        await Promise.all([
          db.organization.findUnique({
            where: { id: orgId },
            select: { name: true, industry: true, status: true },
          }),
          db.branch.findMany({
            where: { organizationId: orgId, isActive: true },
            select: { id: true, name: true, code: true },
          }),
          db.department.findMany({
            where: { organizationId: orgId, isActive: true },
            select: { id: true, name: true },
          }),
          db.organizationMember.findMany({
            where: { organizationId: orgId, status: "ACTIVE" },
            select: {
              id: true,
              jobTitle: true,
              user: { select: { name: true } },
              role: { select: { code: true } },
              department: { select: { name: true } },
            },
          }),
          db.complaint.findMany({
            where: { organizationId: orgId },
            take: 30,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              ticketNumber: true,
              title: true,
              description: true,
              status: true,
              priority: true,
              slaBreached: true,
              slaResolutionDueAt: true,
              sourceProductOrService: true,
              aiSentiment: true,
              aiUrgencyScore: true,
              branch: { select: { name: true } },
              department: { select: { name: true } },
              category: { select: { name: true } },
              createdAt: true,
            },
          }),
          db.feedback.aggregate({
            where: { organizationId: orgId },
            _avg: { rating: true, npsScore: true },
            _count: { id: true },
          }),
          db.aiRootCauseReport.findMany({
            where: { organizationId: orgId },
            take: 10,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              title: true,
              riskLevel: true,
              affectedComplaintCount: true,
              status: true,
            },
          }),
        ]);

      const focusedComplaint = options?.complaintId
        ? await db.complaint.findFirst({
            where: { id: options.complaintId, organizationId: orgId },
            include: {
              branch: { select: { name: true } },
              department: { select: { name: true } },
              category: { select: { name: true } },
              updates: {
                orderBy: { createdAt: "asc" },
                select: {
                  message: true,
                  isInternalNote: true,
                  newStatus: true,
                  createdAt: true,
                },
              },
            },
          })
        : null;

      return {
        scope: "ORGANIZATION_SCOPED",
        organization: org,
        branches,
        departments,
        teamMembers: members.map((m) => ({
          id: m.id,
          name: m.user.name,
          role: m.role.code,
          jobTitle: m.jobTitle,
          department: m.department?.name ?? null,
        })),
        recentComplaints: complaints,
        feedbackSummary: {
          avgRating: feedbackAgg._avg.rating,
          avgNps: feedbackAgg._avg.npsScore,
          count: feedbackAgg._count.id,
        },
        rootCauseReports: reports,
        focusedComplaint,
      };
    }

    // CUSTOMER: strictly own records & public businesses list
    const [ownComplaints, businesses] = await Promise.all([
      db.complaint.findMany({
        where: { customerId: actor.userId },
        take: 15,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          ticketNumber: true,
          title: true,
          status: true,
          priority: true,
          organization: { select: { id: true, name: true } },
          branch: { select: { name: true } },
          updates: {
            where: { isInternalNote: false },
            orderBy: { createdAt: "desc" },
            take: 5,
            select: { message: true, newStatus: true, createdAt: true },
          },
          createdAt: true,
        },
      }),
      db.organization.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          industry: true,
          branches: {
            where: { isActive: true },
            select: { id: true, name: true },
          },
          complaintCategories: {
            where: { isActive: true },
            select: { id: true, name: true },
          },
        },
      }),
    ]);

    return {
      scope: "CUSTOMER_OWN_RECORDS_ONLY",
      customerName: actor.userName,
      ownComplaints,
      availableBusinesses: businesses,
    };
  }
}
