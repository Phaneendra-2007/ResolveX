"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SuperAdminReportsClient() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<{
    generatedAt: string;
    overview: {
      kpis: Record<string, number>;
      businessLeaderboard: Array<{
        name: string;
        industry: string;
        status: string;
        totalComplaints: number;
        unresolvedRatePct: number;
        avgRating: number | null;
      }>;
    };
  } | null>(null);

  async function generateReport() {
    setLoading(true);
    try {
      const res = await fetch("/api/super-admin/reports");
      const json = await res.json();
      if (res.ok && json.success) {
        setReport(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    if (!report) return;
    const headers = [
      "Business",
      "Industry",
      "Status",
      "Total Complaints",
      "Unresolved %",
      "Avg CSAT",
    ];
    const rows = report.overview.businessLeaderboard.map((b) => [
      b.name,
      b.industry,
      b.status,
      String(b.totalComplaints),
      String(b.unresolvedRatePct),
      b.avgRating !== null ? String(b.avgRating) : "N/A",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `resolvex-platform-report-${report.generatedAt.slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Platform Reports
          </h1>
          <p className="text-sm text-[#475569]">
            Generate executive multi-tenant summaries and export CSV reports.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={generateReport} disabled={loading}>
            <FileSpreadsheet className="h-4 w-4" />
            {loading ? "Generating..." : "Generate Live Report"}
          </Button>
          {report && (
            <Button variant="outline" onClick={downloadCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      {report ? (
        <Card>
          <CardHeader>
            <CardTitle>Platform Snapshot ({report.generatedAt.slice(0, 19)})</CardTitle>
            <CardDescription>
              Aggregated from live PostgreSQL records without customer PII.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <pre className="overflow-x-auto rounded-xl bg-[#0B1730] p-4 font-mono text-xs text-slate-100">
              {JSON.stringify(report.overview.kpis, null, 2)}
            </pre>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#64748B]">
            Click &ldquo;Generate Live Report&rdquo; to compile current platform KPIs and
            business metrics.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
