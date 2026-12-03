import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ComplaintWorkspace } from "@/components/business/complaint-workspace";

export const dynamic = "force-dynamic";

export default async function BusinessComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const { id } = await params;

  const [complaint, branches, departments, members] = await Promise.all([
    db.complaint.findFirst({
      where: { id, organizationId: orgId },
      include: {
        customer: { select: { name: true, email: true, phone: true } },
        assignments: { where: { isActive: true }, take: 1 },
        updates: {
          include: { author: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    db.branch.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { name: "asc" },
    }),
    db.department.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { name: "asc" },
    }),
    db.organizationMember.findMany({
      where: { organizationId: orgId, status: "ACTIVE" },
      include: {
        user: { select: { name: true } },
        role: { select: { name: true } },
      },
    }),
  ]);

  if (!complaint) notFound();

  return (
    <ComplaintWorkspace
      complaint={{
        id: complaint.id,
        ticketNumber: complaint.ticketNumber,
        title: complaint.title,
        description: complaint.description,
        status: complaint.status,
        priority: complaint.priority,
        branchId: complaint.branchId,
        departmentId: complaint.departmentId,
        sourceProductOrService: complaint.sourceProductOrService,
        aiSummary: complaint.aiSummary,
        aiSentiment: complaint.aiSentiment,
        aiUrgencyScore: complaint.aiUrgencyScore,
        slaBreached: complaint.slaBreached,
        slaResolutionDueAt: complaint.slaResolutionDueAt?.toISOString() ?? null,
        createdAt: complaint.createdAt.toISOString(),
        customer: complaint.customer,
        assigneeMemberId: complaint.assignments[0]?.memberId ?? null,
        updates: complaint.updates.map((u) => ({
          id: u.id,
          message: u.message,
          isInternalNote: u.isInternalNote,
          previousStatus: u.previousStatus,
          newStatus: u.newStatus,
          createdAt: u.createdAt.toISOString(),
          authorName: u.author.name,
        })),
      }}
      branches={branches.map((b) => ({ id: b.id, name: b.name }))}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      members={members.map((m) => ({
        id: m.id,
        name: m.user.name,
        roleName: m.role.name,
      }))}
    />
  );
}
