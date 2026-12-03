import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, CheckCircle2, Clock, PlusCircle } from "lucide-react";
import { auth } from "@/auth";
import { getCustomerDashboardData } from "@/modules/customer/service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const data = await getCustomerDashboardData(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Welcome back, {session.user.name}
          </h1>
          <p className="text-sm text-[#475569]">
            Track your complaints, read verified business updates, and share feedback.
          </p>
        </div>
        <Link href="/customer/new">
          <Button variant="accent">
            <PlusCircle className="h-4 w-4" />
            Submit New Complaint
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-[#64748B]">
                Active Complaints
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#F97316]">
                {data.stats.active}
              </p>
            </div>
            <Clock className="h-8 w-8 text-[#F97316]/30" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-[#64748B]">
                Resolved Cases
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#059669]">
                {data.stats.resolved}
              </p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-[#059669]/30" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-[#64748B]">
                Unread Alerts
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#2563EB]">
                {data.unreadNotifications}
              </p>
            </div>
            <Bell className="h-8 w-8 text-[#2563EB]/30" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Your Recent Complaints</CardTitle>
            <CardDescription>
              You only see records you personally submitted.
            </CardDescription>
          </div>
          <Link
            href="/customer/complaints"
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            View history
          </Link>
        </CardHeader>
        <CardContent>
          {data.complaints.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#64748B]">
                You haven&apos;t submitted any complaints yet.
              </p>
              <Link href="/customer/new">
                <Button variant="default" size="sm">
                  File your first complaint
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.complaints.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`/customer/complaints/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-4 transition-colors hover:bg-[#F8FAFC]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">
                        {c.ticketNumber}
                      </span>
                      <span className="text-xs font-semibold text-[#64748B]">
                        {c.organization.name}
                      </span>
                    </div>
                    <p className="mt-1 font-bold text-[#0B1730]">{c.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {c.branch?.name ?? "General"} • Filed{" "}
                      {formatRelativeDate(c.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{c.status.replace(/_/g, " ")}</Badge>
                    {c.feedback && (
                      <Badge variant="success">Rated {c.feedback.rating}/5</Badge>
                    )}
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
