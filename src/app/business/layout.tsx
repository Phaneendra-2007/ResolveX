import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { PortalShell, type PortalNavItem } from "@/components/layout/portal-shell";
import { AiCopilotDrawer } from "@/components/ai/ai-copilot-drawer";

export const dynamic = "force-dynamic";

export default async function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/business");
  }

  let orgName = session.user.activeOrganizationName;
  let pendingApprovals = 0;

  if (isDatabaseConfigured()) {
    const orgId = session.user.activeOrganizationId;
    if (!orgId) {
      redirect("/auth/redirect");
    }

    const [membership, pendingCount] = await Promise.all([
      db.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: session.user.id,
            organizationId: orgId,
          },
        },
        include: { organization: { select: { name: true, status: true } } },
      }),
      db.aiActionApproval.count({
        where: { organizationId: orgId, status: "PENDING" },
      }),
    ]);

    if (
      !membership ||
      membership.status !== "ACTIVE" ||
      membership.organization.status === "SUSPENDED"
    ) {
      redirect("/auth/redirect");
    }

    orgName = membership.organization.name;
    pendingApprovals = pendingCount;
  } else if (!session.user.activeOrganizationId) {
    redirect("/auth/redirect");
  }

  const navItems: PortalNavItem[] = [
    { href: "/business", label: "Operations Overview", icon: "dashboard" },
    { href: "/business/complaints", label: "Complaints", icon: "complaints" },
    {
      href: "/business/prevention",
      label: "Prevention Center",
      icon: "prevention",
    },
    {
      href: "/business/approvals",
      label: "AI Approvals",
      icon: "approvals",
      badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined,
    },
    { href: "/business/organization", label: "Branches & Team", icon: "team" },
    { href: "/business/feedback", label: "Feedback & CSAT", icon: "feedback" },
    { href: "/business/reports", label: "Reports", icon: "reports" },
    { href: "/business/settings", label: "Settings & SLAs", icon: "settings" },
  ];

  return (
    <PortalShell
      moduleLabel="Business Admin"
      moduleAccent="blue"
      userName={session.user.name ?? "Team Member"}
      userEmail={session.user.email ?? ""}
      organizationName={orgName}
      navItems={navItems}
      aiDrawerSlot={
        <AiCopilotDrawer agentType="BUSINESS_ADMIN" title="Business AI Copilot" />
      }
    >
      {children}
    </PortalShell>
  );
}
