import "server-only";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/api-response";
import { GeminiService } from "@/lib/ai/gemini-service";
import { AiUsageTrackingService } from "@/lib/ai/ai-usage-tracking-service";
import { recordAuditLog } from "@/lib/audit";

const preventionAiSchema = z.object({
  hypotheses: z.array(z.string()).min(1).max(5),
  confidenceScore: z.number().min(0.1).max(0.99),
  planTitle: z.string().min(5).max(160),
  objective: z.string().min(10).max(400),
  expectedImpact: z.string().min(10).max(300),
  tasks: z
    .array(
      z.object({
        title: z.string().min(5).max(160),
        description: z.string().min(5).max(400),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
      })
    )
    .min(1)
    .max(5),
});

export async function getPreventionCenterOverview(organizationId: string) {
  if (!isDatabaseConfigured()) {
    return {
      reports: [],
      plans: [],
      branchAnalysis: [],
      departmentAnalysis: [],
      productAnalysis: [],
      taskStats: { total: 0, done: 0, inProgress: 0, todo: 0 },
    };
  }

  const [complaints, reports, plans] = await Promise.all([
    db.complaint.findMany({
      where: { organizationId },
      include: {
        branch: { select: { name: true } },
        department: { select: { name: true } },
        category: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.aiRootCauseReport.findMany({
      where: { organizationId },
      include: {
        branch: { select: { name: true } },
        department: { select: { name: true } },
        category: { select: { name: true } },
        preventionPlans: {
          include: { tasks: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.aiPreventionPlan.findMany({
      where: { organizationId },
      include: {
        rootCauseReport: {
          select: { title: true, riskLevel: true, affectedComplaintCount: true },
        },
        tasks: true,
        approvedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const branchMap = new Map<string, number>();
  const deptMap = new Map<string, number>();
  const productMap = new Map<string, number>();

  for (const c of complaints) {
    const b = c.branch?.name ?? "Unassigned Branch";
    const d = c.department?.name ?? "Unassigned Dept";
    const p = c.sourceProductOrService ?? c.category?.name ?? "General Service";
    branchMap.set(b, (branchMap.get(b) ?? 0) + 1);
    deptMap.set(d, (deptMap.get(d) ?? 0) + 1);
    productMap.set(p, (productMap.get(p) ?? 0) + 1);
  }

  const allTasks = plans.flatMap((p) => p.tasks);

  return {
    reports,
    plans,
    branchAnalysis: Array.from(branchMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    departmentAnalysis: Array.from(deptMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    productAnalysis: Array.from(productMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    taskStats: {
      total: allTasks.length,
      done: allTasks.filter((t) => t.status === "DONE").length,
      inProgress: allTasks.filter((t) => t.status === "IN_PROGRESS").length,
      todo: allTasks.filter((t) => t.status === "TODO").length,
    },
  };
}

export async function runPreventionPatternAnalysis(params: {
  organizationId: string;
  actorUserId: string;
}) {
  const complaints = await db.complaint.findMany({
    where: { organizationId: params.organizationId },
    include: {
      branch: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  if (complaints.length === 0) {
    throw new NotFoundError("No complaints available to analyze for recurring patterns.");
  }

  // Deterministic grouping by (branchId + categoryId/title cluster)
  const clusterMap = new Map<
    string,
    {
      key: string;
      branchId: string | null;
      branchName: string;
      departmentId: string | null;
      departmentName: string;
      categoryId: string | null;
      categoryName: string;
      product: string | null;
      items: typeof complaints;
    }
  >();

  for (const c of complaints) {
    const bName = c.branch?.name ?? "All Branches";
    const cName = c.category?.name ?? "General Issue";
    const key = `${c.branchId ?? "all"}::${c.categoryId ?? cName.toLowerCase()}`;
    const existing = clusterMap.get(key) ?? {
      key,
      branchId: c.branchId,
      branchName: bName,
      departmentId: c.departmentId,
      departmentName: c.department?.name ?? "Operations",
      categoryId: c.categoryId,
      categoryName: cName,
      product: c.sourceProductOrService,
      items: [],
    };
    existing.items.push(c);
    clusterMap.set(key, existing);
  }

  // Pick largest recurring cluster
  const sortedClusters = Array.from(clusterMap.values()).sort(
    (a, b) => b.items.length - a.items.length
  );
  const top = sortedClusters[0];

  const highUrgencyCount = top.items.filter(
    (i) => i.priority === "HIGH" || i.priority === "URGENT"
  ).length;

  const verifiedFacts = [
    `${top.items.length} of ${complaints.length} complaints match the "${top.categoryName}" cluster at ${top.branchName}.`,
    `${highUrgencyCount} affected complaints are marked HIGH or URGENT priority.`,
    `Primary department impacted: ${top.departmentName}.`,
    top.product ? `Most cited product/service: ${top.product}.` : "Observed across multiple service lines.",
  ];

  let aiData: z.infer<typeof preventionAiSchema> = {
    hypotheses: [
      `Process bottleneck in ${top.departmentName} at ${top.branchName} may be causing repeated ${top.categoryName.toLowerCase()} failures.`,
      `Standard handoff verification or capacity allocation during peak periods may be insufficient.`,
    ],
    confidenceScore: 0.72,
    planTitle: `${top.branchName} ${top.categoryName} Prevention Plan`,
    objective: `Reduce recurring ${top.categoryName.toLowerCase()} complaints at ${top.branchName} by addressing operational root causes.`,
    expectedImpact: "30-50% reduction in repeat complaints over the next 30 days.",
    tasks: [
      {
        title: `Audit ${top.departmentName} workflow at ${top.branchName}`,
        description: `Review the ${top.items.length} historical tickets in this cluster to pinpoint failure handoffs.`,
        priority: "HIGH",
      },
      {
        title: `Implement pre-closure QA checklist for ${top.categoryName}`,
        description: "Ensure frontline staff verify resolution quality before closing customer cases.",
        priority: "MEDIUM",
      },
    ],
  };

  if (GeminiService.isConfigured()) {
    try {
      const { parsed, raw } = await GeminiService.generateJson(
        {
          systemInstruction:
            "You are ResolveX Prevention Intelligence AI. Analyze verified complaint cluster data, separate root-cause hypotheses clearly from facts, and propose a practical Prevention Plan with concrete operational tasks.",
          prompt: `Verified facts: ${JSON.stringify(verifiedFacts)}
Sample complaint titles/descriptions: ${JSON.stringify(
            top.items.slice(0, 10).map((i) => ({
              ticket: i.ticketNumber,
              title: i.title,
              description: i.description.slice(0, 300),
              priority: i.priority,
            }))
          )}
Return ONLY valid JSON with keys: hypotheses (1-5 strings), confidenceScore (0.1-0.99), planTitle, objective, expectedImpact, tasks ([{ title, description, priority: LOW|MEDIUM|HIGH|URGENT }]).`,
          temperature: 0.2,
        },
        preventionAiSchema
      );
      aiData = parsed;

      await AiUsageTrackingService.recordUsage({
        organizationId: params.organizationId,
        userId: params.actorUserId,
        agentType: "BUSINESS_ADMIN",
        model: raw.model,
        operation: "prevention_root_cause_analysis",
        promptTokens: raw.promptTokens,
        completionTokens: raw.completionTokens,
        totalTokens: raw.totalTokens,
        success: true,
      });
    } catch {
      // Fall back gracefully to deterministic verified analysis if Gemini fails/rate-limits
    }
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - 30 * 86_400_000);
  const riskLevel =
    top.items.length >= 5 || highUrgencyCount >= 3
      ? "HIGH"
      : top.items.length >= 2
      ? "MEDIUM"
      : "LOW";

  const created = await db.$transaction(
    async (tx) => {
      const report = await tx.aiRootCauseReport.create({
        data: {
          organizationId: params.organizationId,
          branchId: top.branchId,
          departmentId: top.departmentId,
          categoryId: top.categoryId,
          title: `Recurring ${top.categoryName} Cluster — ${top.branchName}`,
          patternClusterKey: `${top.key}:${now.toISOString().slice(0, 10)}`,
          productOrService: top.product,
          affectedComplaintCount: top.items.length,
          timeWindowStart: windowStart,
          timeWindowEnd: now,
          verifiedFactsJson: verifiedFacts,
          aiHypothesesJson: aiData.hypotheses,
          confidenceScore: aiData.confidenceScore,
          riskLevel,
          status: "UNDER_REVIEW",
          preventionPlans: {
            create: {
              organizationId: params.organizationId,
              title: aiData.planTitle,
              objective: aiData.objective,
              evidenceSummary: verifiedFacts.join(" "),
              expectedImpact: aiData.expectedImpact,
              baselineComplaintRate: top.items.length,
              approvalStatus: "PENDING_APPROVAL",
              tasks: {
                create: aiData.tasks.map((t) => ({
                  branchId: top.branchId,
                  departmentId: top.departmentId,
                  title: t.title,
                  description: t.description,
                  priority: t.priority,
                  status: "TODO",
                  createdByAi: true,
                })),
              },
            },
          },
        },
        include: {
          preventionPlans: { take: 1 },
        },
      });

      return { report, plan: report.preventionPlans[0] };
    },
    { maxWait: 15_000, timeout: 30_000 }
  );

  await recordAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "PREVENTION_ANALYSIS_RUN",
    resourceType: "AiPreventionPlan",
    resourceId: created.plan.id,
  });

  return created;
}

export async function approvePreventionPlan(params: {
  planId: string;
  organizationId: string;
  reviewerUserId: string;
  decision: "APPROVED" | "REJECTED";
}) {
  const plan = await db.aiPreventionPlan.findFirst({
    where: { id: params.planId, organizationId: params.organizationId },
  });
  if (!plan) throw new NotFoundError("Prevention plan not found");

  if (plan.approvalStatus !== "PENDING_APPROVAL") {
    throw new ForbiddenError("Prevention plan has already been reviewed.");
  }

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    const savedPlan = await tx.aiPreventionPlan.update({
      where: { id: plan.id },
      data: {
        approvalStatus: params.decision === "APPROVED" ? "ACTIVE" : "REJECTED",
        approvedById: params.reviewerUserId,
        approvedAt: now,
      },
    });

    await tx.aiRootCauseReport.update({
      where: { id: plan.rootCauseReportId },
      data: {
        status: params.decision === "APPROVED" ? "ADDRESSED" : "DISMISSED",
      },
    });

    return savedPlan;
  });

  await recordAuditLog({
    actorUserId: params.reviewerUserId,
    organizationId: params.organizationId,
    action: `PREVENTION_PLAN_${params.decision}`,
    resourceType: "AiPreventionPlan",
    resourceId: plan.id,
  });

  return updated;
}

export async function updatePreventionTask(params: {
  taskId: string;
  organizationId: string;
  actorUserId: string;
  status?: "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  assigneeMemberId?: string | null;
}) {
  const task = await db.aiPreventionTask.findFirst({
    where: {
      id: params.taskId,
      preventionPlan: { organizationId: params.organizationId },
    },
    include: { preventionPlan: true },
  });
  if (!task) throw new NotFoundError("Prevention task not found");

  if (params.assigneeMemberId) {
    const member = await db.organizationMember.findFirst({
      where: {
        id: params.assigneeMemberId,
        organizationId: params.organizationId,
        status: "ACTIVE",
      },
    });
    if (!member) throw new NotFoundError("Assignee member not found");
  }

  const updated = await db.aiPreventionTask.update({
    where: { id: task.id },
    data: {
      status: params.status ?? task.status,
      assigneeMemberId:
        params.assigneeMemberId !== undefined
          ? params.assigneeMemberId
          : task.assigneeMemberId,
      completedAt:
        params.status === "DONE"
          ? new Date()
          : params.status
          ? null
          : task.completedAt,
    },
  });

  // Recalculate post-plan complaint rate & mark plan COMPLETED if all tasks are DONE
  const [siblingTasks, report] = await Promise.all([
    db.aiPreventionTask.findMany({
      where: { preventionPlanId: task.preventionPlanId },
      select: { status: true },
    }),
    db.aiRootCauseReport.findUnique({
      where: { id: task.preventionPlan.rootCauseReportId },
      select: { categoryId: true },
    }),
  ]);
  const allDone =
    siblingTasks.length > 0 && siblingTasks.every((t) => t.status === "DONE");

  const postPlanComplaints = await db.complaint.count({
    where: {
      organizationId: params.organizationId,
      createdAt: { gte: task.preventionPlan.createdAt },
      ...(report?.categoryId ? { categoryId: report.categoryId } : {}),
    },
  });

  await db.aiPreventionPlan.update({
    where: { id: task.preventionPlanId },
    data: {
      postPlanComplaintRate: postPlanComplaints,
      ...(allDone && task.preventionPlan.approvalStatus === "ACTIVE"
        ? { approvalStatus: "COMPLETED" }
        : {}),
    },
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "PREVENTION_TASK_UPDATED",
    resourceType: "AiPreventionTask",
    resourceId: task.id,
    metadata: { status: params.status },
  });

  return updated;
}
