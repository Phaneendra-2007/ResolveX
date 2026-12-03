import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendAreaChart, ComparisonBarChart } from "@/components/charts/analytics-charts";
import { getSuperAdminOverview } from "@/modules/super-admin/service";

export const dynamic = "force-dynamic";

export default async function SuperAdminAnalyticsPage() {
  const { monthlyTrends, businessLeaderboard } = await getSuperAdminOverview();

  const atRiskBusinesses = businessLeaderboard.filter(
    (b) => b.unresolvedRatePct >= 40 || (b.avgRating !== null && b.avgRating < 3.5)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Platform Analytics & Spike Detection
        </h1>
        <p className="text-sm text-[#475569]">
          Monitor cross-tenant complaint trends, unresolved rates, and declining CSAT alerts.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Complaint Volume & Resolution Velocity</CardTitle>
            <CardDescription>Monthly complaint intake vs. completed resolutions</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendAreaChart data={monthlyTrends} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Complaint Count by Organization</CardTitle>
            <CardDescription>Distribution across registered tenants</CardDescription>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart
              data={businessLeaderboard.map((b) => ({
                label: b.name.split(" ")[0] ?? b.name,
                value: b.totalComplaints,
              }))}
              valueLabel="Complaints"
              barColor="#2563EB"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attention Queue: High Unresolved Rate or Declining CSAT</CardTitle>
          <CardDescription>
            Businesses with &ge;40% unresolved tickets or CSAT below 3.5 / 5
          </CardDescription>
        </CardHeader>
        <CardContent>
          {atRiskBusinesses.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No organizations currently breach attention thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {atRiskBusinesses.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/60 px-4 py-3"
                >
                  <div>
                    <p className="font-bold text-[#0B1730]">{b.name}</p>
                    <p className="text-xs text-[#475569]">{b.industry}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">
                      {b.unresolvedRatePct}% unresolved
                    </Badge>
                    <Badge variant="neutral">
                      CSAT: {b.avgRating ?? "N/A"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
