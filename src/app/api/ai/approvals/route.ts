import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { AiExecutionService } from "@/lib/ai/ai-execution-service";
import { handleApiError, ok } from "@/lib/api-response";

const reviewSchema = z.object({
  approvalId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reviewNotes: z.string().max(500).optional(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.AI_APPROVALS_REVIEW);
    const approvals = await db.aiActionApproval.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        complaint: { select: { ticketNumber: true, title: true } },
        reviewedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({ approvals });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.AI_APPROVALS_REVIEW);
    const input = reviewSchema.parse(await req.json());

    const result = await AiExecutionService.reviewApproval({
      approvalId: input.approvalId,
      organizationId: ctx.organizationId,
      reviewerUserId: ctx.userId,
      reviewerPermissions: ctx.permissions,
      decision: input.decision,
      reviewNotes: input.reviewNotes,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
