"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ReportData {
  generatedAt: string;
  organizationName: string;
  totals: {
    complaints: number;
    resolved: number;
    slaBreached: number;
    avgRating: number;
  };
  rows: Array<{
    ticketNumber: string;
    title: string;
    status: string;
    priority: string;
    branch: string;
    department: string;
    category: string;
    createdAt: string;
  }>;
}

export function BusinessReportsClient() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ReportData | null>(null);

  async function runReport() {
    setLoading(true);
    try {
      const res = await fetch("/api/business/reports");
      const json = await res.json();
      if (res.ok && json.success) setReport(json.data);
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    if (!report) return;
    const headers = [
      "Ticket",
      "Title",
      "Status",
      "Priority",
      "Branch",
      "Department",
      "Category",
      "Created At",
    ];
    const csv = [
      headers,
      ...report.rows.map((r) => [
        r.ticketNumber,
        r.title,
        r.status,
        r.priority,
        r.branch,
        r.department,
        r.category,
        r.createdAt,
      ]),
    ]
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resolvex-business-report-${report.generatedAt.slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Operational Reports
          </h1>
          <p className="text-sm text-[#475569]">
            Compile branch, department, SLA, and satisfaction metrics for leadership review.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runReport} disabled={loading}>
            <FileSpreadsheet className="h-4 w-4" />
            {loading ? "Compiling..." : "Generate Operational Report"}
          </Button>
          {report && (
            <Button variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      {report ? (
        <Card>
          <CardHeader>
            <CardTitle>{report.organizationName} — Summary</CardTitle>
            <CardDescription>Generated {report.generatedAt.slice(0, 19)}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Complaints</p>
              <p className="text-xl font-extrabold">{report.totals.complaints}</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Resolved</p>
              <p className="text-xl font-extrabold text-[#059669]">
                {report.totals.resolved}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">SLA Breached</p>
              <p className="text-xl font-extrabold text-[#DC2626]">
                {report.totals.slaBreached}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Avg CSAT</p>
              <p className="text-xl font-extrabold text-[#2563EB]">
                {report.totals.avgRating} / 5
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#64748B]">
            Click &ldquo;Generate Operational Report&rdquo; to compile live database statistics.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
