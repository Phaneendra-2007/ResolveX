import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Inbox,
  ShieldAlert,
  Smile,
} from "lucide-react";
import { auth } from "@/auth";
import { getBusinessOverview } from "@/modules/business/service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendAreaChart, ComparisonBarChart } from "@/components/charts/analytics-charts";

export const dynamic = "force-dynamic";

export default async function BusinessOverviewPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const data = await getBusinessOverview(orgId);

  const cards = [
    {
      label: "Open Complaints",
      value: data.openComplaints,
      sub: `${data.totalComplaints} total complaints logged`,
      icon: Inbox,
      tone: "text-[#2563EB] bg-[#EFF6FF]",
    },
    {
      label: "SLA At Risk / Breached",
      value: data.slaAtRiskOrBreached,
      sub: "Due within 4h or overdue",
      icon: AlertTriangle,
      tone: "text-[#DC2626] bg-[#FEF2F2]",
    },
    {
      label: "Customer CSAT",
      value: data.avgRating > 0 ? `${data.avgRating} / 5` : "No ratings",
      sub: `${data.feedbackCount} feedback responses`,
      icon: Smile,
      tone: "text-[#059669] bg-[#ECFDF5]",
    },
    {
      label: "Active Prevention Plans",
      value: data.openPreventionPlans,
      sub: `${data.pendingApprovals} Level-3 AI approvals pending`,
      icon: ShieldAlert,
      tone: "text-[#F97316] bg-[#FFF7ED]",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Business Operations Dashboard
          </h1>
          <p className="text-sm text-[#475569]">
            Live complaint queue, SLA health, branch hotspots, and Prevention Intelligence.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/business/prevention"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
          >
            Prevention Center
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/business/complaints"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Open Queue
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    {c.label}
                  </span>
                  <span className={`rounded-lg p-2 ${c.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[#0B1730]">{c.value}</p>
                <p className="mt-1 text-xs text-[#64748B]">{c.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Complaint Intake vs. Resolution</CardTitle>
            <CardDescription>Daily complaint volume across your organization</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendAreaChart data={data.trendSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Complaints by Branch</CardTitle>
            <CardDescription>Identify branch-level hotspots early</CardDescription>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart
              data={data.branchBreakdown}
              valueLabel="Tickets"
              barColor="#F97316"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Complaints</CardTitle>
            <CardDescription>Click any ticket to inspect timeline, AI insights, and reply</CardDescription>
          </div>
          <Link
            href="/business/complaints"
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentComplaints.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#64748B]">
              No complaints submitted to your organization yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {data.recentComplaints.map((c) => (
                <Link
                  key={c.id}
                  href={`/business/complaints/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#F8FAFC] px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">
                        {c.ticketNumber}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#0B1730]">
                        {c.title}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {c.branchName ?? "Unassigned Branch"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        c.priority === "URGENT"
                          ? "destructive"
                          : c.priority === "HIGH"
                          ? "warning"
                          : "neutral"
                      }
                    >
                      {c.priority}
                    </Badge>
                    <Badge variant="default">{c.status.replace(/_/g, " ")}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
