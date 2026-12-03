import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { PreventionPlanDetailClient } from "@/components/prevention/plan-detail-client";

export const dynamic = "force-dynamic";

export default async function PreventionPlanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const { id } = await params;

  const [plan, members] = await Promise.all([
    db.aiPreventionPlan.findFirst({
      where: { id, organizationId: orgId },
      include: {
        tasks: { orderBy: { createdAt: "asc" } },
      },
    }),
    db.organizationMember.findMany({
      where: { organizationId: orgId, status: "ACTIVE" },
      include: { user: { select: { name: true } } },
    }),
  ]);

  if (!plan) notFound();

  return (
    <PreventionPlanDetailClient
      plan={{
        id: plan.id,
        title: plan.title,
        objective: plan.objective,
        evidenceSummary: plan.evidenceSummary,
        expectedImpact: plan.expectedImpact,
        approvalStatus: plan.approvalStatus,
        baselineComplaintRate: plan.baselineComplaintRate,
        postPlanComplaintRate: plan.postPlanComplaintRate,
        tasks: plan.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          priority: t.priority,
          status: t.status,
          assigneeMemberId: t.assigneeMemberId,
        })),
      }}
      members={members.map((m) => ({ id: m.id, name: m.user.name }))}
    />
  );
}
