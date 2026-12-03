import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ComparisonBarChart } from "@/components/charts/analytics-charts";
import { formatRelativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BusinessFeedbackPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const entries = isDatabaseConfigured()
    ? await db.feedback.findMany({
        where: { organizationId: orgId },
        include: {
          complaint: { select: { ticketNumber: true, title: true } },
          customer: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const avgCsat =
    entries.length > 0
      ? (entries.reduce((s, e) => s + e.rating, 0) / entries.length).toFixed(2)
      : "—";
  const satisfiedRate =
    entries.length > 0
      ? Math.round(
          (entries.filter((e) => e.resolutionSatisfied).length / entries.length) *
            100
        )
      : 0;

  const distribution = [1, 2, 3, 4, 5].map((star) => ({
    label: `${star} Star`,
    value: entries.filter((e) => e.rating === star).length,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Customer Feedback & Satisfaction Analytics
        </h1>
        <p className="text-sm text-[#475569]">
          Track post-resolution ratings, NPS, and customer sentiment trends.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">Average CSAT</p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1730]">{avgCsat} / 5</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Resolution Satisfied Rate
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#059669]">
              {satisfiedRate}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Total Reviews
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#2563EB]">{entries.length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rating Distribution</CardTitle>
          <CardDescription>1-to-5 star customer satisfaction breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          <ComparisonBarChart data={distribution} valueLabel="Responses" barColor="#2563EB" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Customer Feedback Stream</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-sm text-[#64748B]">No customer feedback submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {entries.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl border border-[#E2E8F0] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">
                        {f.complaint.ticketNumber}
                      </span>
                      <span className="text-sm font-bold text-[#0B1730]">
                        {f.customer.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={f.rating >= 4 ? "success" : "warning"}>
                        {f.rating} / 5 Stars
                      </Badge>
                      <Badge variant={f.resolutionSatisfied ? "default" : "destructive"}>
                        {f.resolutionSatisfied ? "Satisfied" : "Unsatisfied"}
                      </Badge>
                    </div>
                  </div>
                  {f.comment && (
                    <p className="text-sm text-[#475569]">{f.comment}</p>
                  )}
                  <p className="text-xs text-[#94A3B8]">
                    {formatRelativeDate(f.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
