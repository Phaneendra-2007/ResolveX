import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth/guards";
import { created, handleApiError, ok } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";
import { createCustomerComplaint } from "@/modules/customer/service";

const createSchema = z.object({
  organizationId: z.string().min(1),
  branchId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  title: z.string().min(5, "Title must be at least 5 characters").max(160).trim(),
  description: z
    .string()
    .min(15, "Please describe the issue with at least 15 characters")
    .max(4000)
    .trim(),
  sourceProductOrService: z.string().max(120).optional().nullable(),
  channel: z.enum(["WEB", "MOBILE_WEB", "AI_ASSISTANT"]).optional(),
  aiConfirmedByCustomer: z.boolean().optional(),
});

export async function GET() {
  try {
    const customer = await requireCustomer();
    const complaints = await db.complaint.findMany({
      where: { customerId: customer.userId },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        branch: { select: { name: true } },
        category: { select: { name: true } },
        feedback: { select: { rating: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({ complaints });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const customer = await requireCustomer();
    assertRateLimit(`complaint-submit:${customer.userId}`, {
      windowMs: 60_000,
      maxRequests: 10,
    });

    const input = createSchema.parse(await req.json());
    const complaint = await createCustomerComplaint({
      customerId: customer.userId,
      organizationId: input.organizationId,
      branchId: input.branchId,
      categoryId: input.categoryId,
      title: input.title,
      description: input.description,
      sourceProductOrService: input.sourceProductOrService,
      channel: input.channel ?? "WEB",
      aiConfirmedByCustomer: input.aiConfirmedByCustomer ?? true,
    });

    return created({ complaint });
  } catch (error) {
    return handleApiError(error);
  }
}
