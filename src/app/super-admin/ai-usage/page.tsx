import { isDatabaseConfigured } from "@/lib/db";
import { getSuperAdminAiTelemetry } from "@/modules/super-admin/service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ComparisonBarChart } from "@/components/charts/analytics-charts";

export const dynamic = "force-dynamic";

export default async function SuperAdminAiUsagePage() {
  const telemetry = isDatabaseConfigured()
    ? await getSuperAdminAiTelemetry()
    : { recentUsage: [], byAgent: [], byOrg: [], recentErrors: [] };

  const totalTokens = telemetry.byAgent.reduce((acc, a) => acc + a.tokens, 0);
  const totalCost = telemetry.byAgent.reduce((acc, a) => acc + a.costUsd, 0);
  const totalRequests = telemetry.byAgent.reduce((acc, a) => acc + a.requests, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Gemini AI Usage & Estimated Costs
        </h1>
        <p className="text-sm text-[#475569]">
          Centralized token telemetry, agent-level activity, and API cost tracking.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Total AI Requests
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1730]">{totalRequests}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Total Tokens Consumed
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#2563EB]">
              {totalTokens.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Estimated Gemini Cost
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#F97316]">
              ${totalCost.toFixed(4)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Requests by Role-Specific Agent</CardTitle>
            <CardDescription>SuperAdminAgent vs. BusinessAdminAgent vs. CustomerAgent</CardDescription>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart
              data={telemetry.byAgent.map((a) => ({
                label: a.agentType,
                value: a.requests,
              }))}
              valueLabel="Requests"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Usage & Cost by Organization</CardTitle>
            <CardDescription>Per-tenant Gemini token consumption</CardDescription>
          </CardHeader>
          <CardContent>
            {telemetry.byOrg.length === 0 ? (
              <p className="text-sm text-[#64748B]">No Gemini API calls logged yet.</p>
            ) : (
              <div className="space-y-3">
                {telemetry.byOrg.map((row) => (
                  <div
                    key={row.organizationName}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-4 py-3 text-sm"
                  >
                    <span className="font-semibold text-[#0B1730]">
                      {row.organizationName}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span>{row.requests} req</span>
                      <span>{row.tokens.toLocaleString()} tok</span>
                      <Badge variant="accent">${row.costUsd.toFixed(4)}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
