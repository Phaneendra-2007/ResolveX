import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { created, handleApiError } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name").max(100).trim(),
  email: z.string().email("Please enter a valid work email").toLowerCase().trim(),
  company: z.string().max(120).trim().optional(),
  message: z
    .string()
    .min(10, "Please share at least 10 characters about your needs")
    .max(2000)
    .trim(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    assertRateLimit(`contact:${ip}`, { windowMs: 60_000, maxRequests: 10 });

    const body = await req.json();
    const input = contactSchema.parse(body);

    const inquiry = await db.contactInquiry.create({
      data: {
        name: input.name,
        email: input.email,
        company: input.company || null,
        message: input.message,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    return created({
      inquiry,
      message: "Thank you for contacting ResolveX. Our team will reach out shortly.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
