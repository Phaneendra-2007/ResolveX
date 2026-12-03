import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { ApprovalsClient } from "@/components/business/approvals-client";

export const dynamic = "force-dynamic";

export default async function BusinessApprovalsPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const approvals = isDatabaseConfigured()
    ? await db.aiActionApproval.findMany({
        where: { organizationId: orgId },
        include: { complaint: { select: { ticketNumber: true } } },
        orderBy: { createdAt: "desc" },
        take: 40,
      })
    : [];

  return (
    <ApprovalsClient
      initialApprovals={approvals.map((a) => ({
        id: a.id,
        actionType: a.actionType,
        rationale: a.rationale,
        status: a.status,
        proposedPayloadJson: a.proposedPayloadJson,
        ticketNumber: a.complaint?.ticketNumber ?? null,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
