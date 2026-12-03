import type { AiAgentType } from "@prisma/client";
import type { AgentStructuredResponse } from "./ai-agent-orchestrator";

interface CustomerComplaintSummary {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  organization: { id: string; name: string };
  branch?: { name: string } | null;
  updates?: Array<{ message: string; newStatus: string | null; createdAt: unknown }>;
}

interface AvailableBusinessSummary {
  id: string;
  name: string;
  industry: string;
  branches: Array<{ id: string; name: string }>;
  complaintCategories: Array<{ id: string; name: string }>;
}

interface TenantComplaintSummary {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  slaBreached: boolean;
  slaResolutionDueAt?: unknown;
  sourceProductOrService?: string | null;
  branch?: { name: string } | null;
  department?: { name: string } | null;
  category?: { name: string } | null;
}

/**
 * Generates a role-scoped response strictly from <authorized_context> when
 * GEMINI_API_KEY is not configured in the server environment.
 */
export function buildLocalAgentFallbackResponse(params: {
  agentType: AiAgentType;
  message: string;
  contextData: Record<string, unknown>;
}): AgentStructuredResponse {
  const { agentType, message, contextData } = params;
  const lower = message.toLowerCase();

  if (agentType === "SUPER_ADMIN") {
    const kpis = (contextData.kpis ?? {}) as Record<string, unknown>;
    const leaderboard = Array.isArray(contextData.businessLeaderboard)
      ? (contextData.businessLeaderboard as Array<Record<string, unknown>>)
      : [];

    const totalOrgs = Number(kpis.totalOrganizations ?? 0);
    const totalComplaints = Number(kpis.totalComplaints ?? 0);
    const unresolved = Number(kpis.unresolvedComplaints ?? kpis.openComplaints ?? 0);
    const resolutionRate = kpis.resolutionRate ?? "—";
    const avgCsat = kpis.averageRating ?? kpis.avgRating ?? "—";

    const highUnresolved = [...leaderboard]
      .sort(
        (a, b) =>
          Number(b.unresolvedCount ?? b.unresolvedComplaints ?? 0) -
          Number(a.unresolvedCount ?? a.unresolvedComplaints ?? 0)
      )
      .slice(0, 3);

    const verifiedFacts = [
      `Active platform scope: ${totalOrgs} organization(s), ${totalComplaints} total complaints, ${unresolved} unresolved.`,
      `Platform resolution rate: ${resolutionRate}% • Average customer rating: ${avgCsat}.`,
    ];

    if (highUnresolved.length > 0) {
      verifiedFacts.push(
        `Top unresolved volume: ${highUnresolved
          .map(
            (b) =>
              `${b.name ?? "Business"} (${b.unresolvedCount ?? b.unresolvedComplaints ?? 0} open)`
          )
          .join(", ")}.`
      );
    }

    return {
      reply:
        lower.includes("spike") || lower.includes("trend")
          ? `Platform telemetry shows ${totalComplaints} total complaints across ${totalOrgs} businesses (${unresolved} currently unresolved). Review the Analytics & Spikes view for category-level movement.`
          : `Here is the live platform snapshot across ${totalOrgs} businesses: ${totalComplaints} total complaints (${unresolved} unresolved), with an average CSAT rating of ${avgCsat}.`,
      verifiedFacts,
      hypotheses: [
        "Higher unresolved counts often indicate SLA bottlenecks in specific branches or unassigned queues.",
      ],
      recommendedNextSteps: [
        "Inspect businesses with high unresolved backlogs in Super Admin → Businesses.",
        "Add GEMINI_API_KEY in .env to enable deep Gemini 2.5 narrative analysis.",
      ],
      draftComplaint: null,
      proposedToolAction: null,
    };
  }

  if (agentType === "BUSINESS_ADMIN") {
    const org = (contextData.organization ?? {}) as { name?: string; industry?: string };
    const complaints = Array.isArray(contextData.recentComplaints)
      ? (contextData.recentComplaints as TenantComplaintSummary[])
      : [];
    const feedback = (contextData.feedbackSummary ?? {}) as {
      avgRating?: number | null;
      count?: number;
    };
    const reports = Array.isArray(contextData.rootCauseReports)
      ? (contextData.rootCauseReports as Array<{ title?: string; riskLevel?: string; affectedComplaintCount?: number }>)
      : [];

    const openTickets = complaints.filter(
      (c) => !["RESOLVED", "CLOSED"].includes(c.status)
    );
    const highRiskTickets = openTickets.filter(
      (c) => c.slaBreached || c.priority === "URGENT" || c.priority === "HIGH"
    );

    const verifiedFacts = [
      `${org.name ?? "Organization"}: ${complaints.length} recent complaint(s), ${openTickets.length} currently open.`,
      `High-priority or SLA-breached open tickets: ${highRiskTickets.length}.`,
      `Feedback average: ${
        typeof feedback.avgRating === "number" ? feedback.avgRating.toFixed(2) : "No ratings yet"
      } (${feedback.count ?? 0} response(s)).`,
    ];

    if (highRiskTickets.length > 0) {
      verifiedFacts.push(
        `Priority attention: ${highRiskTickets
          .slice(0, 3)
          .map((t) => `${t.ticketNumber} (${t.priority} - ${t.title})`)
          .join("; ")}.`
      );
    }

    if (reports.length > 0) {
      verifiedFacts.push(
        `Detected prevention report: ${reports[0].title ?? "Recurring pattern"} (${reports[0].affectedComplaintCount ?? 0} affected).`
      );
    }

    return {
      reply:
        highRiskTickets.length > 0
          ? `${org.name ?? "Your workspace"} currently has ${openTickets.length} open complaints, including ${highRiskTickets.length} high-priority or SLA-risk ticket(s). Prioritize ${highRiskTickets[0].ticketNumber} ("${highRiskTickets[0].title}") first.`
          : `${org.name ?? "Your workspace"} currently has ${openTickets.length} open complaint(s) and ${complaints.length} recent ticket(s) total with no urgent SLA breaches recorded.`,
      verifiedFacts,
      hypotheses: [
        openTickets.length > 0
          ? "Grouping open complaints by branch or category inside the Prevention Intelligence Center helps catch repeat root causes early."
          : "Maintain SLA response checks as new customer complaints arrive.",
      ],
      recommendedNextSteps: [
        highRiskTickets.length > 0
          ? `Open ${highRiskTickets[0].ticketNumber} in Complaints to assign an owner or update status.`
          : "Run Pattern Analysis in Prevention Center after collecting new complaints.",
        "Add GEMINI_API_KEY in .env to enable Gemini 2.5 response drafting and root-cause synthesis.",
      ],
      draftComplaint: null,
      proposedToolAction: null,
    };
  }

  // CUSTOMER agent
  const ownComplaints = Array.isArray(contextData.ownComplaints)
    ? (contextData.ownComplaints as CustomerComplaintSummary[])
    : [];
  const businesses = Array.isArray(contextData.availableBusinesses)
    ? (contextData.availableBusinesses as AvailableBusinessSummary[])
    : [];

  const wantsToFile =
    /(file|submit|create|report|new|complain|delay|damaged|broken|refund|wrong|late|bad|issue|problem)/i.test(
      lower
    );

  if (wantsToFile && businesses.length > 0) {
    const matchedBiz =
      businesses.find((b) => lower.includes(b.name.toLowerCase())) ?? businesses[0];
    const cleanDesc =
      message.trim().length >= 15
        ? message.trim()
        : `${message.trim()} — please investigate and help resolve this issue promptly.`;
    const titleSnippet = message
      .trim()
      .replace(/^(please|help me|i want to|i need to)\s+/i, "")
      .slice(0, 80);
    const draftTitle =
      titleSnippet.length >= 5 ? titleSnippet : `Customer Issue for ${matchedBiz.name}`;

    return {
      reply: `I prepared a complaint draft for **${matchedBiz.name}** based on your message. Please review the details below and click "Confirm & Submit Complaint" when ready.`,
      verifiedFacts: [
        `Target business selected: ${matchedBiz.name} (${matchedBiz.industry}).`,
        `Explicit customer confirmation is required before submitting.`,
      ],
      hypotheses: [
        "Filing with clear order/product details speeds up triage by the operations team.",
      ],
      recommendedNextSteps: [
        "Review the drafted title and description below.",
        "Click Confirm & Submit Complaint to create your trackable ticket.",
      ],
      draftComplaint: {
        organizationId: matchedBiz.id,
        branchId: matchedBiz.branches[0]?.id ?? null,
        categoryId: matchedBiz.complaintCategories[0]?.id ?? null,
        title: draftTitle,
        description: cleanDesc,
        requiresConfirmation: true,
      },
      proposedToolAction: null,
    };
  }

  if (lower.includes("follow-up") || lower.includes("follow up") || lower.includes("polite")) {
    const latest = ownComplaints[0];
    return {
      reply: latest
        ? `Here is a polite follow-up template you can copy into **${latest.ticketNumber}** (${latest.title}):\n\n"Hello ${latest.organization.name} team, I am following up on ticket ${latest.ticketNumber} (${latest.status.replace(/_/g, " ")}). Could you share an update on the current progress and expected resolution timeline? Thank you!"`
        : `Here is a polite follow-up template:\n\n"Hello team, I am checking in on my recent complaint to understand the next steps and expected resolution timeline. Thank you for your help."`,
      verifiedFacts: latest
        ? [`Latest complaint: ${latest.ticketNumber} (${latest.status}) with ${latest.organization.name}.`]
        : ["You have no submitted complaints on file yet."],
      hypotheses: [],
      recommendedNextSteps: [
        latest
          ? `Open ${latest.ticketNumber} in Complaint History to post this follow-up.`
          : "Submit a new complaint from File a Complaint or ask me to draft one for you.",
      ],
      draftComplaint: null,
      proposedToolAction: null,
    };
  }

  const latest = ownComplaints[0];
  const latestUpdate = latest?.updates?.[0];
  return {
    reply: latest
      ? `You currently have ${ownComplaints.length} complaint(s). Your most recent ticket is **${latest.ticketNumber}** ("${latest.title}") for ${latest.organization.name}, currently marked **${latest.status.replace(/_/g, " ")}**${latestUpdate ? ` — latest update: "${latestUpdate.message}"` : ""}.`
      : `You don't have any complaints submitted yet. Describe your issue here and mention the business name, and I will draft a complaint for your confirmation!`,
    verifiedFacts: ownComplaints
      .slice(0, 3)
      .map(
        (c) =>
          `${c.ticketNumber}: ${c.title} • ${c.status.replace(/_/g, " ")} (${c.organization.name})`
      ),
    hypotheses: [],
    recommendedNextSteps: [
      latest
        ? `Open ${latest.ticketNumber} in Complaint History to view full timeline updates.`
        : "Tell me which business and what happened to draft a complaint right away.",
    ],
    draftComplaint: null,
    proposedToolAction: null,
  };
}

export function buildLocalComplaintTriageFallback(params: {
  ticketNumber: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  departments: Array<{ id: string; name: string }>;
  members: Array<{ id: string; user: { name: string } }>;
  categories: Array<{ name: string }>;
}) {
  const combined = `${params.title} ${params.description}`.toLowerCase();
  const isAngry = /(furious|unacceptable|worst|scam|lawsuit|terrible|damaged|missing)/i.test(
    combined
  );
  const sentiment = isAngry ? ("ANGRY" as const) : ("FRUSTRATED" as const);
  const recommendedPriority = /(urgent|immediately|broken|stolen|spoiled|lost|missing)/i.test(
    combined
  )
    ? ("HIGH" as const)
    : params.priority;

  return {
    summary: `Customer reported "${params.title}" (${params.ticketNumber}). Needs structured review and timely response.`,
    suggestedCategory: params.categories[0]?.name ?? "General Service",
    sentiment,
    urgencyScore: recommendedPriority === "URGENT" ? 90 : recommendedPriority === "HIGH" ? 75 : 55,
    recommendedPriority,
    recommendedDepartment: params.departments[0]?.name ?? "Customer Operations",
    recommendedAssigneeMemberId: params.members[0]?.id ?? null,
    duplicateTicketNumbers: [],
    slaRiskAssessment: `Monitor ${recommendedPriority} SLA window closely and acknowledge customer promptness.`,
    resolutionSuggestions: [
      "Verify order/service logs associated with this ticket.",
      "Share a transparent status update and ETA with the customer.",
      "Log recurring signals in Prevention Center if similar issues appear.",
    ],
    draftCustomerResponse: `Thank you for bringing ${params.ticketNumber} to our attention. We have reviewed your report regarding "${params.title}" and our operations team is actively investigating. We will update you promptly with the next resolution step.`,
    rootCauseSignal: "Operational review pending confirmation (local fallback triage).",
  };
}
