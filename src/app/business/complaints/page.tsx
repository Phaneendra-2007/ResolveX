import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { ComplaintsQueue } from "@/components/business/complaints-queue";

export const dynamic = "force-dynamic";

export default async function BusinessComplaintsPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const complaints = isDatabaseConfigured()
    ? await db.complaint.findMany({
        where: { organizationId: orgId },
        include: {
          customer: { select: { name: true } },
          branch: { select: { name: true } },
          department: { select: { name: true } },
          assignments: {
            where: { isActive: true },
            include: { member: { include: { user: { select: { name: true } } } } },
          },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <ComplaintsQueue
      initialComplaints={complaints.map((c) => ({
        id: c.id,
        ticketNumber: c.ticketNumber,
        title: c.title,
        status: c.status,
        priority: c.priority,
        customerName: c.customer.name,
        branchName: c.branch?.name ?? null,
        departmentName: c.department?.name ?? null,
        assigneeName: c.assignments[0]?.member.user.name ?? null,
        aiSentiment: c.aiSentiment,
        slaBreached: c.slaBreached,
        createdAt: c.createdAt.toISOString(),
      }))}
    />
  );
}
