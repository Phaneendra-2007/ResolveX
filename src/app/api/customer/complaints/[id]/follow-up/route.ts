import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireComplaintOwnershipForCustomer } from "@/lib/auth/guards";
import { created, handleApiError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

const followUpSchema = z.object({
  message: z.string().min(2).max(2000).trim(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { customer, complaint } = await requireComplaintOwnershipForCustomer(id);
    const input = followUpSchema.parse(await req.json());

    const update = await db.complaintUpdate.create({
      data: {
        complaintId: complaint.id,
        authorUserId: customer.userId,
        message: input.message,
        isInternalNote: false,
      },
      include: {
        author: { select: { name: true } },
      },
    });

    await recordAuditLog({
      actorUserId: customer.userId,
      organizationId: complaint.organizationId,
      action: "CUSTOMER_FOLLOW_UP_POSTED",
      resourceType: "ComplaintUpdate",
      resourceId: update.id,
    });

    return created({ update });
  } catch (error) {
    return handleApiError(error);
  }
}
