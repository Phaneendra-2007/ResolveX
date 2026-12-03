import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth/guards";
import { handleApiError, ok } from "@/lib/api-response";

const markReadSchema = z.object({
  notificationId: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  try {
    const customer = await requireCustomer();
    const notifications = await db.notification.findMany({
      where: { userId: customer.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok({ notifications });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const customer = await requireCustomer();
    const input = markReadSchema.parse(await req.json());
    const now = new Date();

    if (input.markAll) {
      await db.notification.updateMany({
        where: { userId: customer.userId, isRead: false },
        data: { isRead: true, readAt: now },
      });
    } else if (input.notificationId) {
      await db.notification.updateMany({
        where: { id: input.notificationId, userId: customer.userId },
        data: { isRead: true, readAt: now },
      });
    }

    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
