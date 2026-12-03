"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatRelativeDate } from "@/lib/utils";

interface CustomerComplaintDetailProps {
  complaint: {
    id: string;
    ticketNumber: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    organizationName: string;
    branchName: string | null;
    categoryName: string | null;
    createdAt: string;
    updates: Array<{
      id: string;
      message: string;
      authorName: string;
      newStatus: string | null;
      createdAt: string;
    }>;
    feedback: {
      rating: number;
      npsScore: number | null;
      resolutionSatisfied: boolean;
      comment: string | null;
    } | null;
  };
}

const PROGRESS_STEPS = ["SUBMITTED", "TRIAGED", "IN_PROGRESS", "RESOLVED"];

export function CustomerComplaintDetailClient({
  complaint,
}: CustomerComplaintDetailProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [updatesList, setUpdatesList] = useState(complaint.updates);
  const [feedbackState, setFeedbackState] = useState(complaint.feedback);
  const [followUp, setFollowUp] = useState("");
  const [sendingFollowUp, setSendingFollowUp] = useState(false);

  const [rating, setRating] = useState(5);
  const [resolutionSatisfied, setResolutionSatisfied] = useState(true);
  const [comment, setComment] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stepIndex = PROGRESS_STEPS.indexOf(
    complaint.status === "CLOSED" ? "RESOLVED" : complaint.status
  );

  async function submitFollowUp(e: React.FormEvent) {
    e.preventDefault();
    const msg = followUp.trim();
    if (!msg) return;
    setSendingFollowUp(true);
    setError(null);
    try {
      const res = await fetch(`/api/customer/complaints/${complaint.id}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Unable to send follow-up message.");
        return;
      }
      const createdUpdate = json?.data?.update;
      setUpdatesList((prev) => [
        ...prev,
        {
          id: createdUpdate?.id ?? `opt-${Date.now()}`,
          message: createdUpdate?.message ?? msg,
          authorName: createdUpdate?.author?.name ?? "You",
          newStatus: null,
          createdAt: createdUpdate?.createdAt ?? new Date().toISOString(),
        },
      ]);
      setFollowUp("");
      setNotice("Follow-up sent to the business team.");
      startTransition(() => router.refresh());
    } finally {
      setSendingFollowUp(false);
    }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setSavingFeedback(true);
    setError(null);
    try {
      const res = await fetch(`/api/customer/complaints/${complaint.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          resolutionSatisfied,
          comment: comment || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to submit feedback.");
        return;
      }
      setFeedbackState({
        rating,
        npsScore: null,
        resolutionSatisfied,
        comment: comment || null,
      });
      setNotice("Thank you for your feedback!");
      startTransition(() => router.refresh());
    } finally {
      setSavingFeedback(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link
          href="/customer/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Complaint History
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#2563EB]">
                {complaint.ticketNumber}
              </span>
              <span className="text-sm font-semibold text-[#475569]">
                {complaint.organizationName}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-[#0B1730] sm:text-2xl">
              {complaint.title}
            </h1>
          </div>
          <Badge variant="default">{complaint.status.replace(/_/g, " ")}</Badge>
        </div>
      </div>

      {/* Live Status Tracker */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Resolution Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-2 pt-2">
            {PROGRESS_STEPS.map((st, idx) => {
              const reached = stepIndex >= idx || complaint.status === "ESCALATED";
              return (
                <div key={st} className="space-y-1.5">
                  <div
                    className={cn(
                      "h-2 rounded-full transition-colors",
                      reached ? "bg-[#2563EB]" : "bg-[#E2E8F0]"
                    )}
                  />
                  <p className="text-[11px] font-semibold text-[#475569]">
                    {st.replace(/_/g, " ")}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {notice && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#047857]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your Submitted Details</CardTitle>
          <CardDescription>
            {complaint.branchName ?? "General"} •{" "}
            {complaint.categoryName ?? "Uncategorized"} • Filed{" "}
            {formatRelativeDate(complaint.createdAt)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0B1730]">
            {complaint.description}
          </p>
        </CardContent>
      </Card>

      {/* Business Updates & Follow-up */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Updates & Messages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {updatesList.map((u) => (
            <div
              key={u.id}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm"
            >
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold text-[#0B1730]">{u.authorName}</span>
                <span className="text-[#64748B]">{formatRelativeDate(u.createdAt)}</span>
              </div>
              <p className="text-[#334155]">{u.message}</p>
            </div>
          ))}

          <form onSubmit={submitFollowUp} className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <Label>Send a Follow-Up Message</Label>
            <Textarea
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              placeholder="Share additional context or respond to the business team..."
              required
            />
            <Button type="submit" disabled={sendingFollowUp}>
              <Send className="h-4 w-4" />
              {sendingFollowUp ? "Sending..." : "Send Follow-Up"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Feedback & Satisfaction Rating */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customer Satisfaction & Feedback</CardTitle>
          <CardDescription>
            Rate how well your issue was handled so the business can improve.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {feedbackState ? (
            <div className="space-y-2 rounded-xl bg-[#ECFDF5] p-4 text-sm">
              <p className="font-bold text-[#047857]">
                You rated this resolution {feedbackState.rating} / 5 stars
              </p>
              {feedbackState.comment && (
                <p className="text-[#334155]">{feedbackState.comment}</p>
              )}
            </div>
          ) : (
            <form onSubmit={submitFeedback} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Overall Rating</Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={cn(
                        "flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold cursor-pointer",
                        rating >= star
                          ? "border-[#F97316] bg-[#FFF7ED] text-[#C2410C]"
                          : "border-[#E2E8F0] bg-white text-[#64748B]"
                      )}
                    >
                      <Star className="h-4 w-4 fill-current" />
                      {star}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-[#0B1730]">
                <input
                  type="checkbox"
                  checked={resolutionSatisfied}
                  onChange={(e) => setResolutionSatisfied(e.target.checked)}
                />
                I am satisfied with the resolution
              </label>

              <div className="space-y-1.5">
                <Label>Comments (optional)</Label>
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what worked well or what could be prevented next time..."
                />
              </div>

              <Button type="submit" variant="accent" disabled={savingFeedback}>
                {savingFeedback ? "Submitting..." : "Submit Feedback"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
