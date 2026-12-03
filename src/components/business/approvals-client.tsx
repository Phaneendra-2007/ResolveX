"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/utils";

interface ApprovalItem {
  id: string;
  actionType: string;
  rationale: string;
  status: string;
  proposedPayloadJson: unknown;
  ticketNumber: string | null;
  createdAt: string;
}

export function ApprovalsClient({
  initialApprovals,
}: {
  initialApprovals: ApprovalItem[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [items, setItems] = useState(initialApprovals);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function decide(approvalId: string, decision: "APPROVED" | "REJECTED") {
    setBusyId(approvalId);
    const previous = items;
    setItems((prev) =>
      prev.map((a) => (a.id === approvalId ? { ...a, status: decision } : a))
    );
    try {
      const res = await fetch("/api/ai/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalId, decision }),
      });
      if (res.ok) {
        startTransition(() => router.refresh());
      } else {
        setItems(previous);
      }
    } catch {
      setItems(previous);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Level-3 AI Action Approvals
        </h1>
        <p className="text-sm text-[#475569]">
          Refunds, compensation, permission updates, and deletions proposed by AI require
          explicit Business Admin sign-off before execution.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Approval Queue ({items.length})</CardTitle>
          <CardDescription>Idempotency-protected human-in-the-loop governance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No Level-3 AI action proposals recorded yet.
            </p>
          ) : (
            items.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0B1730]">{a.actionType}</span>
                    {a.ticketNumber && (
                      <Badge variant="default">{a.ticketNumber}</Badge>
                    )}
                    <Badge
                      variant={
                        a.status === "PENDING"
                          ? "warning"
                          : a.status === "APPROVED"
                          ? "success"
                          : "destructive"
                      }
                    >
                      {a.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#475569]">{a.rationale}</p>
                  <p className="text-[11px] text-[#94A3B8]">
                    Proposed {formatRelativeDate(a.createdAt)}
                  </p>
                </div>

                {a.status === "PENDING" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      disabled={busyId === a.id}
                      onClick={() => decide(a.id, "APPROVED")}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === a.id}
                      onClick={() => decide(a.id, "REJECTED")}
                    >
                      <X className="h-3.5 w-3.5 text-[#DC2626]" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
