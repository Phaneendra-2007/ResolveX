import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireComplaintOwnershipForCustomer } from "@/lib/auth/guards";
import { ConflictError, created, handleApiError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  npsScore: z.number().int().min(0).max(10).optional().nullable(),
  resolutionSatisfied: z.boolean(),
  comment: z.string().max(1500).trim().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { customer, complaint } = await requireComplaintOwnershipForCustomer(id);
    const input = feedbackSchema.parse(await req.json());

    const existing = await db.feedback.findUnique({
      where: { complaintId: complaint.id },
    });
    if (existing) {
      throw new ConflictError("Feedback has already been submitted for this complaint.");
    }

    const feedback = await db.feedback.create({
      data: {
        complaintId: complaint.id,
        organizationId: complaint.organizationId,
        customerId: customer.userId,
        rating: input.rating,
        npsScore: input.npsScore ?? null,
        resolutionSatisfied: input.resolutionSatisfied,
        comment: input.comment ?? null,
        aiSentimentTag:
          input.rating >= 4
            ? "POSITIVE"
            : input.rating === 3
            ? "NEUTRAL"
            : "FRUSTRATED",
      },
    });

    await recordAuditLog({
      actorUserId: customer.userId,
      organizationId: complaint.organizationId,
      action: "CUSTOMER_FEEDBACK_SUBMITTED",
      resourceType: "Feedback",
      resourceId: feedback.id,
    });

    return created({ feedback });
  } catch (error) {
    return handleApiError(error);
  }
}
