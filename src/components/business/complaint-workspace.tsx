"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, Lock, Sparkles, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatRelativeDate } from "@/lib/utils";

interface WorkspaceProps {
  complaint: {
    id: string;
    ticketNumber: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    branchId: string | null;
    departmentId: string | null;
    sourceProductOrService: string | null;
    aiSummary: string | null;
    aiSentiment: string | null;
    aiUrgencyScore: number | null;
    slaBreached: boolean;
    slaResolutionDueAt: string | null;
    createdAt: string;
    customer: { name: string; email: string; phone: string | null };
    assigneeMemberId: string | null;
    updates: Array<{
      id: string;
      message: string;
      isInternalNote: boolean;
      previousStatus: string | null;
      newStatus: string | null;
      createdAt: string;
      authorName: string;
    }>;
  };
  branches: Array<{ id: string; name: string }>;
  departments: Array<{ id: string; name: string }>;
  members: Array<{ id: string; name: string; roleName: string }>;
}

export function ComplaintWorkspace({
  complaint,
  branches,
  departments,
  members,
}: WorkspaceProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [status, setStatus] = useState(complaint.status);
  const [priority, setPriority] = useState(complaint.priority);
  const [branchId, setBranchId] = useState(complaint.branchId ?? "");
  const [departmentId, setDepartmentId] = useState(complaint.departmentId ?? "");
  const [assigneeMemberId, setAssigneeMemberId] = useState(
    complaint.assigneeMemberId ?? ""
  );
  const [updates, setUpdates] = useState(complaint.updates);
  const [message, setMessage] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{
    summary: string;
    suggestedCategory: string;
    sentiment: string;
    urgencyScore: number;
    recommendedPriority: string;
    recommendedDepartment: string;
    slaRiskAssessment: string;
    resolutionSuggestions: string[];
    draftCustomerResponse: string;
    duplicateTicketNumbers: string[];
    rootCauseSignal: string;
  } | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  async function runAiTriage() {
    setAiLoading(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/ai/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ANALYZE_COMPLAINT",
          complaintId: complaint.id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedbackMsg(json?.error?.message ?? "AI triage unavailable.");
        return;
      }
      setAiAnalysis(json.data.analysis);
      startTransition(() => router.refresh());
    } finally {
      setAiLoading(false);
    }
  }

  async function saveProperties() {
    setSaving(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/business/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          priority,
          branchId: branchId || null,
          departmentId: departmentId || null,
          assigneeMemberId: assigneeMemberId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedbackMsg(json?.error?.message ?? "Failed to update ticket.");
        return;
      }
      setFeedbackMsg("Complaint routing & status saved.");
      startTransition(() => router.refresh());
    } finally {
      setSaving(false);
    }
  }

  async function postUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSaving(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/business/complaints/${complaint.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          message,
          isInternalNote,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedbackMsg(json?.error?.message ?? "Unable to post update.");
        return;
      }
      const postedText = message;
      setUpdates((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          message: postedText,
          isInternalNote,
          previousStatus: complaint.status,
          newStatus: status,
          createdAt: new Date().toISOString(),
          authorName: "You",
        },
      ]);
      setMessage("");
      setFeedbackMsg(
        isInternalNote
          ? "Internal note added."
          : "Reply sent to customer and notification logged."
      );
      startTransition(() => router.refresh());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/business/complaints"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Complaints
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-[#2563EB]">
              {complaint.ticketNumber}
            </span>
            <h1 className="text-xl font-extrabold text-[#0B1730] sm:text-2xl">
              {complaint.title}
            </h1>
          </div>
          <p className="text-xs text-[#64748B]">
            Submitted by {complaint.customer.name} ({complaint.customer.email}) on{" "}
            {formatRelativeDate(complaint.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={complaint.slaBreached ? "destructive" : "default"}>
            {complaint.slaBreached ? "SLA Breached" : status.replace(/_/g, " ")}
          </Badge>
          <Badge variant="accent">{priority}</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>Customer Complaint Statement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0B1730]">
                {complaint.description}
              </p>
              {complaint.sourceProductOrService && (
                <p className="text-xs text-[#64748B]">
                  <strong>Product / Service:</strong>{" "}
                  {complaint.sourceProductOrService}
                </p>
              )}
            </CardContent>
          </Card>

          {(complaint.aiSummary || complaint.aiSentiment || aiAnalysis) ? (
            <Card className="border-[#BFDBFE] bg-[#EFF6FF]/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-[#2563EB]" />
                  Business Admin AI Triage & Drafts
                </CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={runAiTriage}
                  disabled={aiLoading}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                  {aiLoading ? "Analyzing..." : "Re-run Gemini Triage"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {(aiAnalysis?.summary || complaint.aiSummary) && (
                  <p>{aiAnalysis?.summary || complaint.aiSummary}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {(aiAnalysis?.sentiment || complaint.aiSentiment) && (
                    <Badge variant="default">
                      Sentiment: {aiAnalysis?.sentiment || complaint.aiSentiment}
                    </Badge>
                  )}
                  {(aiAnalysis?.urgencyScore ?? complaint.aiUrgencyScore) !== null && (
                    <Badge variant="accent">
                      Urgency: {aiAnalysis?.urgencyScore ?? complaint.aiUrgencyScore}/100
                    </Badge>
                  )}
                  {aiAnalysis && (
                    <>
                      <Badge variant="warning">
                        Suggested Priority: {aiAnalysis.recommendedPriority}
                      </Badge>
                      <Badge variant="neutral">
                        Dept: {aiAnalysis.recommendedDepartment}
                      </Badge>
                    </>
                  )}
                </div>
                {aiAnalysis && (
                  <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-xs">
                    <p>
                      <strong>SLA Risk:</strong> {aiAnalysis.slaRiskAssessment}
                    </p>
                    <p>
                      <strong>Root-Cause Signal:</strong> {aiAnalysis.rootCauseSignal}
                    </p>
                    {aiAnalysis.duplicateTicketNumbers.length > 0 && (
                      <p>
                        <strong>Potential Duplicates:</strong>{" "}
                        {aiAnalysis.duplicateTicketNumbers.join(", ")}
                      </p>
                    )}
                    <div>
                      <strong>Suggested Steps:</strong>
                      <ul className="mt-1 list-disc pl-4">
                        {aiAnalysis.resolutionSuggestions.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      onClick={() => {
                        setIsInternalNote(false);
                        setMessage(aiAnalysis.draftCustomerResponse);
                      }}
                    >
                      Insert AI Draft Reply Below
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-[#CBD5E1]">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="text-sm text-[#475569]">
                  Run Gemini Business Admin AI for classification, sentiment, duplicate detection, and a draft response.
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={runAiTriage}
                  disabled={aiLoading}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiLoading ? "Analyzing..." : "Analyze with Gemini AI"}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Resolution Timeline & Communication</CardTitle>
              <CardDescription>
                Public updates notify the customer; internal notes remain strictly staff-only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {updates.length === 0 ? (
                <p className="text-sm text-[#64748B]">No updates posted yet.</p>
              ) : (
                <div className="space-y-3">
                  {updates.map((u) => (
                    <div
                      key={u.id}
                      className={cn(
                        "rounded-xl border p-4 text-sm",
                        u.isInternalNote
                          ? "border-[#FDE68A] bg-[#FFFBEB]"
                          : "border-[#E2E8F0] bg-[#F8FAFC]"
                      )}
                    >
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0B1730]">
                          {u.authorName}
                          {u.isInternalNote && (
                            <span className="ml-2 inline-flex items-center gap-1 text-[#B45309]">
                              <Lock className="h-3 w-3" />
                              Internal Note
                            </span>
                          )}
                        </span>
                        <span className="text-[#64748B]">
                          {formatRelativeDate(u.createdAt)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-[#334155]">{u.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={postUpdate} className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex items-center justify-between">
                  <Label>Add Response or Internal Note</Label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                    />
                    Internal Staff Note Only
                  </label>
                </div>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isInternalNote
                      ? "Write an internal operational note (hidden from customer)..."
                      : "Write a helpful, clear update for the customer..."
                  }
                  required
                />
                {feedbackMsg && (
                  <p className="text-xs font-semibold text-[#2563EB]">
                    {feedbackMsg}
                  </p>
                )}
                <Button type="submit" disabled={saving}>
                  <Send className="h-4 w-4" />
                  {isInternalNote ? "Save Internal Note" : "Send Customer Reply"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCheck className="h-4 w-4 text-[#2563EB]" />
                Triage & Assignment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="SUBMITTED">Submitted</option>
                  <option value="TRIAGED">Triaged</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_CUSTOMER">Waiting Customer</option>
                  <option value="ESCALATED">Escalated</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Branch</Label>
                <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Operational Assignee</Label>
                <Select
                  value={assigneeMemberId}
                  onChange={(e) => setAssigneeMemberId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.roleName})
                    </option>
                  ))}
                </Select>
              </div>

              <Button
                type="button"
                variant="navy"
                className="w-full"
                onClick={saveProperties}
                disabled={saving}
              >
                {saving ? "Saving..." : "Update Assignment & Status"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
