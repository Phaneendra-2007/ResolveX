import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPreventionCenterOverview } from "@/modules/prevention/service";
import { PreventionCenterClient } from "@/components/prevention/prevention-center-client";

export const dynamic = "force-dynamic";

export default async function BusinessPreventionPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const data = await getPreventionCenterOverview(orgId);

  return (
    <PreventionCenterClient
      reports={data.reports.map((r) => ({
        id: r.id,
        title: r.title,
        riskLevel: r.riskLevel,
        status: r.status,
        affectedComplaintCount: r.affectedComplaintCount,
        confidenceScore: r.confidenceScore,
        branchName: r.branch?.name ?? null,
        departmentName: r.department?.name ?? null,
        verifiedFacts: Array.isArray(r.verifiedFactsJson)
          ? (r.verifiedFactsJson as string[])
          : [],
        aiHypotheses: Array.isArray(r.aiHypothesesJson)
          ? (r.aiHypothesesJson as string[])
          : [],
      }))}
      plans={data.plans.map((p) => ({
        id: p.id,
        title: p.title,
        objective: p.objective,
        expectedImpact: p.expectedImpact,
        approvalStatus: p.approvalStatus,
        baselineComplaintRate: p.baselineComplaintRate,
        postPlanComplaintRate: p.postPlanComplaintRate,
        tasksTotal: p.tasks.length,
        tasksDone: p.tasks.filter((t) => t.status === "DONE").length,
      }))}
      branchAnalysis={data.branchAnalysis}
      departmentAnalysis={data.departmentAnalysis}
      productAnalysis={data.productAnalysis}
      taskStats={data.taskStats}
    />
  );
}
