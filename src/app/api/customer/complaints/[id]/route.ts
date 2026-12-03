import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireComplaintOwnershipForCustomer } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { complaint } = await requireComplaintOwnershipForCustomer(id);

    const detail = await db.complaint.findUnique({
      where: { id: complaint.id },
      include: {
        organization: { select: { id: true, name: true } },
        branch: { select: { name: true } },
        department: { select: { name: true } },
        category: { select: { name: true } },
        updates: {
          where: { isInternalNote: false }, // Never expose internal staff notes to customers
          include: {
            author: { select: { name: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        feedback: true,
      },
    });

    return ok({ complaint: detail });
  } catch (error) {
    return handleApiError(error);
  }
}
