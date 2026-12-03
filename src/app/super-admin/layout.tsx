import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { PortalShell, type PortalNavItem } from "@/components/layout/portal-shell";
import { AiCopilotDrawer } from "@/components/ai/ai-copilot-drawer";

export const dynamic = "force-dynamic";

const SUPER_ADMIN_NAV: PortalNavItem[] = [
  { href: "/super-admin", label: "Platform Overview", icon: "dashboard" },
  { href: "/super-admin/businesses", label: "Businesses", icon: "businesses" },
  { href: "/super-admin/analytics", label: "Analytics & Spikes", icon: "analytics" },
  { href: "/super-admin/ai-usage", label: "AI Usage & Costs", icon: "aiUsage" },
  { href: "/super-admin/system-health", label: "System Health", icon: "health" },
  { href: "/super-admin/audit-logs", label: "Audit Logs", icon: "audit" },
  { href: "/super-admin/reports", label: "Platform Reports", icon: "reports" },
  { href: "/super-admin/settings", label: "Platform Settings", icon: "settings" },
];

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/super-admin");
  }

  if (isDatabaseConfigured()) {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { platformRole: true, isActive: true },
    });
    if (!user || !user.isActive || user.platformRole !== "SUPER_ADMIN") {
      redirect("/auth/redirect");
    }
  } else if (session.user.platformRole !== "SUPER_ADMIN") {
    redirect("/auth/redirect");
  }

  return (
    <PortalShell
      moduleLabel="Super Admin"
      moduleAccent="navy"
      userName={session.user.name ?? "Platform Admin"}
      userEmail={session.user.email ?? ""}
      navItems={SUPER_ADMIN_NAV}
      aiDrawerSlot={
        <AiCopilotDrawer agentType="SUPER_ADMIN" title="Super Admin AI" />
      }
    >
      {children}
    </PortalShell>
  );
}
