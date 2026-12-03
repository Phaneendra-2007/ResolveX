import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/api-response";
import { AiPermissionService } from "@/lib/ai/ai-permission-service";
import { AiAgentOrchestrator } from "@/lib/ai/ai-agent-orchestrator";
import { GeminiService, sanitizeUntrustedText } from "@/lib/ai/gemini-service";
import { AiUsageTrackingService } from "@/lib/ai/ai-usage-tracking-service";
import { AiExecutionService } from "@/lib/ai/ai-execution-service";
import { buildLocalComplaintTriageFallback } from "@/lib/ai/local-assistant-fallback";

const complaintTriageSchema = z.object({
  summary: z.string().min(5),
  suggestedCategory: z.string().min(2),
  sentiment: z.enum(["POSITIVE", "NEUTRAL", "FRUSTRATED", "ANGRY"]),
  urgencyScore: z.number().int().min(1).max(100),
  recommendedPriority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  recommendedDepartment: z.string(),
  recommendedAssigneeMemberId: z.string().nullable(),
  duplicateTicketNumbers: z.array(z.string()).default([]),
  slaRiskAssessment: z.string(),
  resolutionSuggestions: z.array(z.string()).min(1),
  draftCustomerResponse: z.string().min(10),
  rootCauseSignal: z.string(),
});

export type ComplaintTriageResult = z.infer<typeof complaintTriageSchema>;

export class BusinessAdminAgent {
  static async ask(params: {
    message: string;
    conversationId?: string | null;
    organizationId?: string | null;
    complaintId?: string | null;
  }) {
    return AiAgentOrchestrator.runChat({
      agentType: "BUSINESS_ADMIN",
      message: params.message,
      conversationId: params.conversationId,
      organizationId: params.organizationId,
      complaintId: params.complaintId,
    });
  }

  static async analyzeComplaint(complaintId: string) {
    const actor = await AiPermissionService.authorizeAgentCall("BUSINESS_ADMIN");
    if (!actor.organizationId) {
      throw new NotFoundError("Organization scope required");
    }

    const [complaint, recentPeers, departments, members, categories] =
      await Promise.all([
        db.complaint.findFirst({
          where: { id: complaintId, organizationId: actor.organizationId },
          include: {
            branch: { select: { name: true } },
            department: { select: { name: true } },
            category: { select: { name: true } },
          },
        }),
        db.complaint.findMany({
          where: {
            organizationId: actor.organizationId,
            id: { not: complaintId },
          },
          take: 15,
          orderBy: { createdAt: "desc" },
          select: {
            ticketNumber: true,
            title: true,
            status: true,
            createdAt: true,
          },
        }),
        db.department.findMany({
          where: { organizationId: actor.organizationId, isActive: true },
          select: { id: true, name: true },
        }),
        db.organizationMember.findMany({
          where: {
            organizationId: actor.organizationId,
            status: "ACTIVE",
            isOperationalAssignee: true,
          },
          select: {
            id: true,
            jobTitle: true,
            user: { select: { name: true } },
            department: { select: { name: true } },
          },
        }),
        db.complaintCategory.findMany({
          where: { organizationId: actor.organizationId, isActive: true },
          select: { name: true },
        }),
      ]);

    if (!complaint) {
      throw new NotFoundError("Complaint not found in your organization");
    }

    const prompt = `
Analyze this customer complaint for an operations team.
<complaint>
Ticket: ${complaint.ticketNumber}
Title: ${sanitizeUntrustedText(complaint.title, 200)}
Description: ${sanitizeUntrustedText(complaint.description, 3000)}
Priority: ${complaint.priority}
Status: ${complaint.status}
Branch: ${complaint.branch?.name ?? "Unassigned"}
Product/Service: ${complaint.sourceProductOrService ?? "Unspecified"}
SLA Due: ${complaint.slaResolutionDueAt?.toISOString() ?? "Not set"}
</complaint>

<organization_options>
Categories: ${JSON.stringify(categories.map((c) => c.name))}
Departments: ${JSON.stringify(departments)}
Operational Members: ${JSON.stringify(members.map((m) => ({ id: m.id, name: m.user.name, title: m.jobTitle, dept: m.department?.name })))}
Recent Peer Tickets (check duplicates): ${JSON.stringify(recentPeers)}
</organization_options>

Return ONLY valid JSON with keys:
summary, suggestedCategory, sentiment (POSITIVE|NEUTRAL|FRUSTRATED|ANGRY), urgencyScore (1-100), recommendedPriority (LOW|MEDIUM|HIGH|URGENT), recommendedDepartment, recommendedAssigneeMemberId (must be one of the provided member ids or null), duplicateTicketNumbers (array), slaRiskAssessment, resolutionSuggestions (array of strings), draftCustomerResponse, rootCauseSignal.`;

    let analysis: ComplaintTriageResult;
    if (!GeminiService.isConfigured()) {
      analysis = buildLocalComplaintTriageFallback({
        ticketNumber: complaint.ticketNumber,
        title: complaint.title,
        description: complaint.description,
        priority: complaint.priority,
        departments,
        members,
        categories,
      });
    } else {
      try {
        const { parsed, raw } = await GeminiService.generateJson(
          {
            model: actor.modelName,
            systemInstruction:
              "You are ResolveX BusinessAdminAgent. Provide accurate, structured triage and empathetic professional response drafts based solely on the provided context. Never invent member IDs.",
            prompt,
            temperature: 0.15,
          },
          complaintTriageSchema
        );
        analysis = parsed;

        await AiUsageTrackingService.recordUsage({
          organizationId: actor.organizationId,
          userId: actor.userId,
          agentType: "BUSINESS_ADMIN",
          model: raw.model,
          operation: "complaint_triage",
          promptTokens: raw.promptTokens,
          completionTokens: raw.completionTokens,
          totalTokens: raw.totalTokens,
          success: true,
        });
      } catch (err) {
        await AiUsageTrackingService.recordUsage({
          organizationId: actor.organizationId,
          userId: actor.userId,
          agentType: "BUSINESS_ADMIN",
          model: actor.modelName,
          operation: "complaint_triage",
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          success: false,
          errorCode: err instanceof Error ? err.name : "GEMINI_ERROR",
        });
        throw err;
      }
    }

    // Store Level-1 analysis safely via AiExecutionService
    await AiExecutionService.executeTool({
      actor,
      toolName: "record_complaint_analysis",
      rawArgs: {
        complaintId: complaint.id,
        summary: analysis.summary,
        sentiment: analysis.sentiment,
        urgencyScore: analysis.urgencyScore,
        suggestedCategory: analysis.suggestedCategory,
      },
      idempotencyKey: `triage:${complaint.id}:${Date.now()}`,
    });

    await db.aiRecommendation.create({
      data: {
        organizationId: actor.organizationId,
        complaintId: complaint.id,
        recommendationType: "TRIAGE_AND_RESOLUTION",
        title: `Recommended ${analysis.recommendedPriority} priority -> ${analysis.recommendedDepartment}`,
        rationale: analysis.slaRiskAssessment,
        isVerifiedFact: false,
      },
    });

    return analysis;
  }
}
