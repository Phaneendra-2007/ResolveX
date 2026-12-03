import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { CustomerComplaintDetailClient } from "@/components/customer/complaint-detail-client";

export const dynamic = "force-dynamic";

export default async function CustomerComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;

  const complaint = await db.complaint.findFirst({
    where: { id, customerId: session.user.id },
    include: {
      organization: { select: { name: true } },
      branch: { select: { name: true } },
      category: { select: { name: true } },
      updates: {
        where: { isInternalNote: false },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
      feedback: true,
    },
  });

  if (!complaint) notFound();

  return (
    <CustomerComplaintDetailClient
      complaint={{
        id: complaint.id,
        ticketNumber: complaint.ticketNumber,
        title: complaint.title,
        description: complaint.description,
        status: complaint.status,
        priority: complaint.priority,
        organizationName: complaint.organization.name,
        branchName: complaint.branch?.name ?? null,
        categoryName: complaint.category?.name ?? null,
        createdAt: complaint.createdAt.toISOString(),
        updates: complaint.updates.map((u) => ({
          id: u.id,
          message: u.message,
          authorName: u.author.name,
          newStatus: u.newStatus,
          createdAt: u.createdAt.toISOString(),
        })),
        feedback: complaint.feedback
          ? {
              rating: complaint.feedback.rating,
              npsScore: complaint.feedback.npsScore,
              resolutionSatisfied: complaint.feedback.resolutionSatisfied,
              comment: complaint.feedback.comment,
            }
          : null,
      }}
    />
  );
}
