import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { PortalShell, type PortalNavItem } from "@/components/layout/portal-shell";
import { AiCopilotDrawer } from "@/components/ai/ai-copilot-drawer";

export const dynamic = "force-dynamic";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/customer");
  }

  let unreadCount = 0;
  if (isDatabaseConfigured()) {
    const [user, unread] = await Promise.all([
      db.user.findUnique({
        where: { id: session.user.id },
        select: { isActive: true, platformRole: true },
      }),
      db.notification.count({
        where: { userId: session.user.id, isRead: false },
      }),
    ]);
    if (!user || !user.isActive || user.platformRole === "SUPER_ADMIN") {
      redirect("/auth/redirect");
    }
    unreadCount = unread;
  }

  const navItems: PortalNavItem[] = [
    { href: "/customer", label: "My Overview", icon: "dashboard" },
    { href: "/customer/new", label: "File a Complaint", icon: "newComplaint" },
    { href: "/customer/complaints", label: "Complaint History", icon: "complaints" },
    {
      href: "/customer/notifications",
      label: "Notifications",
      icon: "notifications",
      badge: unreadCount > 0 ? String(unreadCount) : undefined,
    },
  ];

  return (
    <PortalShell
      moduleLabel="Customer"
      moduleAccent="orange"
      userName={session.user.name ?? "Customer"}
      userEmail={session.user.email ?? ""}
      navItems={navItems}
      aiDrawerSlot={
        <AiCopilotDrawer agentType="CUSTOMER" title="Customer AI Assistant" />
      }
    >
      {children}
    </PortalShell>
  );
}
