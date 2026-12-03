"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Building2,
  BarChart3,
  Cpu,
  CreditCard,
  Activity,
  FileCheck2,
  FileSpreadsheet,
  Settings,
  Inbox,
  ShieldAlert,
  Users,
  MessageSquareHeart,
  PlusCircle,
  Bell,
  Sparkles,
  LogOut,
  Menu,
  X,
  CheckSquare,
  Loader2,
} from "lucide-react";
import { ResolveXLogo } from "@/components/brand/resolvex-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ICON_MAP = {
  dashboard: LayoutDashboard,
  businesses: Building2,
  analytics: BarChart3,
  aiUsage: Cpu,
  subscriptions: CreditCard,
  health: Activity,
  audit: FileCheck2,
  reports: FileSpreadsheet,
  settings: Settings,
  complaints: Inbox,
  prevention: ShieldAlert,
  approvals: CheckSquare,
  team: Users,
  feedback: MessageSquareHeart,
  newComplaint: PlusCircle,
  notifications: Bell,
} as const;

export type NavIconName = keyof typeof ICON_MAP;

export interface PortalNavItem {
  href: string;
  label: string;
  icon: NavIconName;
  badge?: string;
}

interface PortalShellProps {
  moduleLabel: string;
  moduleAccent: "navy" | "blue" | "orange";
  userName: string;
  userEmail: string;
  organizationName?: string | null;
  navItems: PortalNavItem[];
  aiDrawerSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  moduleLabel,
  moduleAccent,
  userName,
  userEmail,
  organizationName,
  navItems,
  aiDrawerSlot,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingNav, setPendingNav] = useState<{ href: string; fromPathname: string } | null>(null);

  const badgeVariant =
    moduleAccent === "navy"
      ? "navy"
      : moduleAccent === "orange"
      ? "accent"
      : "default";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E2E8F0]">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between px-2 pt-1">
          <ResolveXLogo href="/" size="sm" />
          <Badge variant={badgeVariant} className="text-[10px]">
            {moduleLabel}
          </Badge>
        </div>

        {organizationName && (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              Active Business
            </p>
            <p className="truncate text-sm font-bold text-[#0B1730]">
              {organizationName}
            </p>
          </div>
        )}

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              item.href === pathname ||
              (item.href.split("/").length > 2 &&
                pathname.startsWith(item.href + "/"));
            const isPending =
              pendingNav?.href === item.href &&
              pendingNav.fromPathname === pathname &&
              !isActive;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  setMobileOpen(false);
                  if (!isActive) setPendingNav({ href: item.href, fromPathname: pathname });
                }}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.98]",
                  isActive
                    ? "bg-[#EFF6FF] text-[#1D4ED8] font-semibold"
                    : isPending
                    ? "bg-[#EFF6FF]/70 text-[#2563EB]"
                    : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1730]"
                )}
              >
                <span className="flex items-center gap-2.5">
                  {isPending ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#2563EB]" />
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <Badge variant="accent" className="text-[10px] px-1.5 py-0">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E2E8F0] p-4 space-y-3">
        <div className="px-2">
          <p className="truncate text-sm font-bold text-[#0B1730]">{userName}</p>
          <p className="truncate text-xs text-[#64748B]">{userEmail}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start text-[#475569]"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1730]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 z-20 rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0B1730] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#475569] lg:hidden">
              {moduleLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {aiDrawerSlot ?? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#475569]">
                <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                Gemini AI Governed
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
