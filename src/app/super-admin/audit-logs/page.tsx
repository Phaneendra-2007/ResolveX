import { db, isDatabaseConfigured } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function SuperAdminAuditLogsPage() {
  const logs = isDatabaseConfigured()
    ? await db.auditLog.findMany({
        take: 100,
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { email: true, name: true } },
          organization: { select: { name: true } },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Platform Audit Logs
        </h1>
        <p className="text-sm text-[#475569]">
          Immutable security, authentication, tenant lifecycle, and AI governance trail.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events ({logs.length})</CardTitle>
          <CardDescription>Showing up to 100 most recent audit records</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="p-6 text-sm text-[#64748B]">No audit records logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                    <th className="px-6 py-3 font-semibold">Timestamp</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Organization</th>
                    <th className="px-6 py-3 font-semibold">Resource</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-6 py-3 font-mono text-xs text-[#64748B]">
                        {log.createdAt.toISOString().replace("T", " ").slice(0, 19)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="default">{log.action}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#0B1730]">
                        {log.actor?.email ?? "System"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        {log.organization?.name ?? "Platform"}
                      </td>
                      <td className="px-6 py-3 font-mono text-xs text-[#475569]">
                        {log.resourceType}
                        {log.resourceId ? `:${log.resourceId.slice(0, 8)}` : ""}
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
