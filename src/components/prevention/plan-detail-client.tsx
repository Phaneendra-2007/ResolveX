"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  assigneeMemberId: string | null;
}

interface PlanDetailProps {
  plan: {
    id: string;
    title: string;
    objective: string;
    evidenceSummary: string;
    expectedImpact: string;
    approvalStatus: string;
    baselineComplaintRate: number | null;
    postPlanComplaintRate: number | null;
    tasks: TaskItem[];
  };
  members: Array<{ id: string; name: string }>;
}

export function PreventionPlanDetailClient({ plan, members }: PlanDetailProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [approvalStatus, setApprovalStatus] = useState(plan.approvalStatus);
  const [tasks, setTasks] = useState(plan.tasks);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function decidePlan(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    setNotice(null);
    const prevStatus = approvalStatus;
    setApprovalStatus(decision);
    try {
      const res = await fetch(`/api/prevention/plans/${plan.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (res.ok) {
        setNotice(
          decision === "APPROVED"
            ? "Prevention Plan approved and activated."
            : "Prevention Plan rejected."
        );
        startTransition(() => router.refresh());
      } else {
        setApprovalStatus(prevStatus);
      }
    } catch {
      setApprovalStatus(prevStatus);
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(
    taskId: string,
    payload: { status?: string; assigneeMemberId?: string | null }
  ) {
    setBusy(true);
    const prevTasks = tasks;
    setTasks((cur) =>
      cur.map((t) =>
        t.id === taskId
          ? {
              ...t,
              ...(payload.status ? { status: payload.status as TaskItem["status"] } : {}),
              ...(payload.assigneeMemberId !== undefined
                ? { assigneeMemberId: payload.assigneeMemberId }
                : {}),
            }
          : t
      )
    );
    try {
      const res = await fetch(`/api/prevention/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setNotice("Preventive task updated and effectiveness rate recalculated.");
        startTransition(() => router.refresh());
      } else {
        setTasks(prevTasks);
      }
    } catch {
      setTasks(prevTasks);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/business/prevention"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Prevention Center
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0B1730]">{plan.title}</h1>
            <p className="text-sm text-[#475569]">{plan.objective}</p>
          </div>
          <Badge variant="accent">{approvalStatus.replace(/_/g, " ")}</Badge>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#047857]">
          {notice}
        </div>
      )}

      {approvalStatus === "PENDING_APPROVAL" && (
        <Card className="border-[#FED7AA] bg-[#FFF7ED]/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[#C2410C]" />
              Business Admin Approval Required
            </CardTitle>
            <CardDescription>
              Approve this Prevention Plan to activate preventive operational tasks and
              track post-plan complaint frequency reduction.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button disabled={busy} onClick={() => decidePlan("APPROVED")}>
              <Check className="h-4 w-4" />
              Approve & Activate Plan
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => decidePlan("REJECTED")}
            >
              <X className="h-4 w-4 text-[#DC2626]" />
              Reject Plan
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Baseline Cluster Count
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0B1730]">
              {plan.baselineComplaintRate ?? "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Post-Plan Frequency
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#059669]">
              {plan.postPlanComplaintRate ?? "0"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Expected Impact
            </p>
            <p className="mt-2 text-sm font-bold text-[#2563EB]">
              {plan.expectedImpact}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Verified Evidence Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[#334155]">{plan.evidenceSummary}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preventive Task Management</CardTitle>
          <CardDescription>
            Assign operational owners and track completion to verify complaint drop.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] p-4"
            >
              <div className="space-y-1 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#0B1730]">{task.title}</span>
                  <Badge variant="neutral">{task.priority}</Badge>
                </div>
                {task.description && (
                  <p className="text-xs text-[#475569]">{task.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={task.assigneeMemberId ?? ""}
                  disabled={busy}
                  onChange={(e) =>
                    updateTask(task.id, {
                      assigneeMemberId: e.target.value || null,
                    })
                  }
                  className="h-9 w-44 text-xs"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>

                <Select
                  value={task.status}
                  disabled={busy}
                  onChange={(e) => updateTask(task.id, { status: e.target.value })}
                  className="h-9 w-36 text-xs"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="BLOCKED">Blocked</option>
                  <option value="DONE">Done</option>
                </Select>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
