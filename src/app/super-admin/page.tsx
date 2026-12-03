import Link from "next/link";
import {
  Building2,
  Cpu,
  MessageSquareWarning,
  Smile,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendAreaChart, ComparisonBarChart } from "@/components/charts/analytics-charts";
import { getSuperAdminOverview } from "@/modules/super-admin/service";

export const dynamic = "force-dynamic";

export default async function SuperAdminOverviewPage() {
  const data = await getSuperAdminOverview();
  const { kpis, monthlyTrends, businessLeaderboard, dbConnected } = data;

  const statCards = [
    {
      label: "Registered Businesses",
      value: kpis.totalBusinesses,
      sub: `${kpis.activeBusinesses} active workspaces`,
      icon: Building2,
      color: "text-[#2563EB] bg-[#EFF6FF]",
    },
    {
      label: "Platform Complaints",
      value: kpis.totalComplaints,
      sub: `${kpis.unresolvedComplaints} currently unresolved`,
      icon: MessageSquareWarning,
      color: "text-[#F97316] bg-[#FFF7ED]",
    },
    {
      label: "Avg Platform CSAT",
      value: kpis.avgCsat > 0 ? `${kpis.avgCsat} / 5` : "No ratings yet",
      sub: `${kpis.totalCustomers} customer profiles`,
      icon: Smile,
      color: "text-[#059669] bg-[#ECFDF5]",
    },
    {
      label: "Gemini AI (30d)",
      value: kpis.aiRequests30d,
      sub: `Est. $${kpis.aiEstimatedCostUsd30d.toFixed(4)} USD`,
      icon: Cpu,
      color: "text-[#0B1730] bg-[#F1F5F9]",
    },
  ];

  const barData = businessLeaderboard.slice(0, 6).map((b) => ({
    label: b.name.split(" ")[0] ?? b.name,
    value: b.unresolvedRatePct,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1730]">
            Platform Overview
          </h1>
          <p className="text-sm text-[#475569]">
            Aggregate tenant health, complaint velocity, and Gemini AI telemetry.
          </p>
        </div>
        <Link
          href="/super-admin/businesses"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1730] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162647]"
        >
          Manage Businesses
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!dbConnected && (
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm text-[#92400E]">
          PostgreSQL is not connected yet. Configure <code className="font-mono">DATABASE_URL</code>{" "}
          and run <code className="font-mono">npx prisma migrate deploy && npm run db:seed</code>{" "}
          to populate live platform data.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    {card.label}
                  </span>
                  <span className={`rounded-lg p-2 ${card.color}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[#0B1730]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">{card.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Complaint Volume vs. Resolved</CardTitle>
            <CardDescription>Platform-wide aggregate ticket flow</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendAreaChart
              data={monthlyTrends}
              primaryLabel="Total Complaints"
              secondaryLabel="Resolved"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unresolved Rate (%) by Business</CardTitle>
            <CardDescription>
              Highlights tenants requiring operational or SLA review
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart
              data={barData}
              valueLabel="Unresolved %"
              barColor="#F97316"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Business Performance Snapshot</CardTitle>
            <CardDescription>
              Privacy-preserving operational metrics (customer PII excluded)
            </CardDescription>
          </div>
          <Badge variant="neutral">
            <Users className="h-3 w-3" />
            {kpis.totalCustomers} Customers
          </Badge>
        </CardHeader>
        <CardContent>
          {businessLeaderboard.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#64748B]">
              No businesses registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
                    <th className="py-3 pr-4 font-semibold">Business</th>
                    <th className="py-3 pr-4 font-semibold">Industry</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 pr-4 font-semibold">Complaints</th>
                    <th className="py-3 pr-4 font-semibold">Unresolved %</th>
                    <th className="py-3 font-semibold">Avg CSAT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {businessLeaderboard.map((biz) => (
                    <tr key={biz.id}>
                      <td className="py-3 pr-4 font-semibold text-[#0B1730]">
                        {biz.name}
                      </td>
                      <td className="py-3 pr-4 text-[#475569]">{biz.industry}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            biz.status === "ACTIVE"
                              ? "success"
                              : biz.status === "TRIAL"
                              ? "default"
                              : "destructive"
                          }
                        >
                          {biz.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono">{biz.totalComplaints}</td>
                      <td className="py-3 pr-4 font-mono">
                        <span
                          className={
                            biz.unresolvedRatePct > 50
                              ? "font-bold text-[#DC2626]"
                              : "text-[#0B1730]"
                          }
                        >
                          {biz.unresolvedRatePct}%
                        </span>
                      </td>
                      <td className="py-3 font-mono">
                        {biz.avgRating ? `${biz.avgRating} / 5` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
