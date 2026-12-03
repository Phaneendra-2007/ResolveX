import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCustomerDashboardData } from "@/modules/customer/service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomerComplaintsHistoryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { complaints } = await getCustomerDashboardData(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Complaint History
        </h1>
        <p className="text-sm text-[#475569]">
          Track status transitions, verified business replies, and feedback status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Submitted Complaints ({complaints.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {complaints.length === 0 ? (
            <p className="text-sm text-[#64748B]">No complaints found.</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {complaints.map((c) => (
                <Link
                  key={c.id}
                  href={`/customer/complaints/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-[#F8FAFC] px-2 rounded-lg"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">
                        {c.ticketNumber}
                      </span>
                      <span className="text-xs font-semibold text-[#475569]">
                        {c.organization.name}
                      </span>
                    </div>
                    <p className="mt-1 font-bold text-[#0B1730]">{c.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {c.category?.name ?? "General"} •{" "}
                      {formatRelativeDate(c.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{c.status.replace(/_/g, " ")}</Badge>
                    <Badge variant="neutral">{c.priority}</Badge>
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
