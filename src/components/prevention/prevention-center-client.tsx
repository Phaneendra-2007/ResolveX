"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ComparisonBarChart } from "@/components/charts/analytics-charts";

interface ReportItem {
  id: string;
  title: string;
  riskLevel: string;
  status: string;
  affectedComplaintCount: number;
  confidenceScore: number;
  branchName: string | null;
  departmentName: string | null;
  verifiedFacts: string[];
  aiHypotheses: string[];
}

interface PlanItem {
  id: string;
  title: string;
  objective: string;
  expectedImpact: string;
  approvalStatus: string;
  baselineComplaintRate: number | null;
  postPlanComplaintRate: number | null;
  tasksTotal: number;
  tasksDone: number;
}

export function PreventionCenterClient({
  reports,
  plans,
  branchAnalysis,
  departmentAnalysis,
  productAnalysis,
  taskStats,
}: {
  reports: ReportItem[];
  plans: PlanItem[];
  branchAnalysis: Array<{ label: string; value: number }>;
  departmentAnalysis: Array<{ label: string; value: number }>;
  productAnalysis: Array<{ label: string; value: number }>;
  taskStats: { total: number; done: number; inProgress: number; todo: number };
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function triggerAnalysis() {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/prevention/analyze", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Unable to run pattern analysis.");
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("Network error running prevention analysis.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="accent" className="mb-1.5">
            Signature Intelligence Loop
          </Badge>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Prevention Intelligence Center
          </h1>
          <p className="text-sm text-[#475569]">
            Detect recurring complaint patterns, separate verified facts from AI
            hypotheses, approve Prevention Plans, and track repeat-rate reduction.
          </p>
        </div>

        <Button
          variant="accent"
          onClick={triggerAnalysis}
          disabled={analyzing}
        >
          <Sparkles className="h-4 w-4" />
          {analyzing ? "Scanning Patterns..." : "Run Pattern & Root-Cause Scan"}
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Task & Effectiveness Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Root-Cause Clusters
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1730]">
              {reports.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Prevention Plans
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#2563EB]">
              {plans.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Tasks Completed
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#059669]">
              {taskStats.done} / {taskStats.total}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Pending Approval
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#F97316]">
              {plans.filter((p) => p.approvalStatus === "PENDING_APPROVAL").length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Branch, Dept & Product Analytics */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Branch-Wise Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart data={branchAnalysis} barColor="#2563EB" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Department-Wise Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart data={departmentAnalysis} barColor="#F97316" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Product / Service Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ComparisonBarChart data={productAnalysis} barColor="#0B1730" />
          </CardContent>
        </Card>
      </div>

      {/* Root-Cause Reports: Facts vs. AI Hypotheses */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0B1730]">
          Root-Cause Discovery Reports (Facts vs. AI Hypotheses)
        </h2>
        {reports.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-[#64748B]">
              No recurring patterns scanned yet. Click &ldquo;Run Pattern &amp;
              Root-Cause Scan&rdquo; above to analyze your complaint history.
            </CardContent>
          </Card>
        ) : (
          reports.map((r) => (
            <Card key={r.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{r.title}</CardTitle>
                  <CardDescription>
                    {r.affectedComplaintCount} affected complaints •{" "}
                    {r.branchName ?? "All Branches"} •{" "}
                    {r.departmentName ?? "Operations"}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      r.riskLevel === "HIGH" || r.riskLevel === "CRITICAL"
                        ? "destructive"
                        : "warning"
                    }
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {r.riskLevel} Risk
                  </Badge>
                  <Badge variant="neutral">{r.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    <ShieldCheck className="h-4 w-4" />
                    Verified Facts (PostgreSQL Evidence)
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#0B1730]">
                    {r.verifiedFacts.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/70 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                    <span className="flex items-center gap-1.5">
                      <BrainCircuit className="h-4 w-4" />
                      AI Root-Cause Hypotheses
                    </span>
                    <span>{Math.round(r.confidenceScore * 100)}% Confidence</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#0B1730]">
                    {r.aiHypotheses.map((h) => (
                      <li key={h}>• {h}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Preventive Action Plans */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-[#0B1730]">
          Preventive Action Plans & Effectiveness
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      plan.approvalStatus === "ACTIVE" ||
                      plan.approvalStatus === "COMPLETED"
                        ? "success"
                        : plan.approvalStatus === "PENDING_APPROVAL"
                        ? "warning"
                        : "destructive"
                    }
                  >
                    {plan.approvalStatus.replace(/_/g, " ")}
                  </Badge>
                  <span className="font-mono text-xs text-[#64748B]">
                    {plan.tasksDone}/{plan.tasksTotal} tasks done
                  </span>
                </div>
                <CardTitle className="pt-2 text-base">{plan.title}</CardTitle>
                <CardDescription>{plan.objective}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#334155]">
                  <p>
                    <strong>Expected Impact:</strong> {plan.expectedImpact}
                  </p>
                  <p className="mt-1">
                    <strong>Frequency Baseline vs. Post-Plan:</strong>{" "}
                    {plan.baselineComplaintRate ?? "—"} →{" "}
                    {plan.postPlanComplaintRate ?? "Tracking"}
                  </p>
                </div>
                <Link href={`/business/prevention/plans/${plan.id}`} className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB]" />
                    Open Plan, Approvals & Tasks
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
