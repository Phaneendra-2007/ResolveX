import { getSuperAdminSystemHealth } from "@/modules/super-admin/service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function SuperAdminSystemHealthPage() {
  const health = await getSuperAdminSystemHealth();

  const checks = [
    {
      name: "PostgreSQL Database",
      status: health.dbReachable
        ? "Healthy"
        : health.dbConfigured
        ? "Unreachable"
        : "Not Configured",
      variant: health.dbReachable ? ("success" as const) : ("warning" as const),
      detail:
        health.dbLatencyMs !== null
          ? `Query latency: ${health.dbLatencyMs}ms`
          : "Check DATABASE_URL in .env",
    },
    {
      name: "Google Gemini API Credentials",
      status: health.geminiConfigured ? "Configured" : "Pending Key",
      variant: health.geminiConfigured ? ("success" as const) : ("warning" as const),
      detail: health.geminiConfigured
        ? `Default model: ${health.geminiModel}`
        : "Set GEMINI_API_KEY in server environment",
    },
    {
      name: "Auth.js Session Signing",
      status: health.authConfigured ? "Active" : "Missing Secret",
      variant: health.authConfigured ? ("success" as const) : ("destructive" as const),
      detail: "HTTP-only signed sessions + DB verification enabled",
    },
    {
      name: "AI Execution Guardrails",
      status: "Protected",
      variant: "default" as const,
      detail: `${health.failedAiCount} blocked/failed tool execution events logged`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">System Health</h1>
        <p className="text-sm text-[#475569]">
          Real-time runtime checks for PostgreSQL, Gemini configuration, and security boundaries.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {checks.map((c) => (
          <Card key={c.name}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">{c.name}</CardTitle>
              <Badge variant={c.variant}>{c.status}</Badge>
            </CardHeader>
            <CardContent>
              <CardDescription>{c.detail}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
