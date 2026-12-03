"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, CheckCircle2, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DraftComplaint {
  organizationId: string;
  branchId?: string | null;
  categoryId?: string | null;
  title: string;
  description: string;
  requiresConfirmation: true;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  verifiedFacts?: string[];
  hypotheses?: string[];
  recommendedNextSteps?: string[];
  draftComplaint?: DraftComplaint | null;
  toolNote?: string | null;
}

const SUGGESTED_PROMPTS: Record<"SUPER_ADMIN" | "BUSINESS_ADMIN" | "CUSTOMER", string[]> = {
  SUPER_ADMIN: [
    "Show total platform performance.",
    "Which businesses have high unresolved complaint rates?",
    "Which businesses show declining satisfaction?",
    "Identify unusual complaint spikes.",
  ],
  BUSINESS_ADMIN: [
    "Which complaints are at highest SLA risk right now?",
    "Summarize recurring branch or department issues.",
    "Recommend priority and assignment improvements for open tickets.",
  ],
  CUSTOMER: [
    "Help me file a complaint about a delayed delivery.",
    "Explain the latest verified update on my complaint.",
    "Help me draft a polite follow-up message.",
  ],
};

export function AiCopilotDrawer({
  agentType,
  title,
  complaintId,
}: {
  agentType: "SUPER_ADMIN" | "BUSINESS_ADMIN" | "CUSTOMER";
  title: string;
  complaintId?: string;
}) {
  const router = useRouter();
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<"GEMINI_LIVE" | "LOCAL_FALLBACK" | null>(null);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingIdx, setConfirmingIdx] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openDrawer() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setRendered(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setVisible(true);
        setTimeout(() => inputRef.current?.focus(), 220);
      });
    });
  }

  function closeDrawer() {
    setVisible(false);
    closeTimerRef.current = setTimeout(() => {
      setRendered(false);
      closeTimerRef.current = null;
    }, 280);
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!rendered) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rendered]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [turns, loading, error]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError(null);
    setTurns((prev) => [...prev, { role: "user", content: text }]);
    setInput("");

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentType,
          message: text,
          conversationId,
          complaintId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "AI assistant is unavailable right now.");
        return;
      }

      setConversationId(json.data.conversationId);
      if (json.data.aiMode) setAiMode(json.data.aiMode);
      const r = json.data.response;
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: r.reply,
          verifiedFacts: r.verifiedFacts,
          hypotheses: r.hypotheses,
          recommendedNextSteps: r.recommendedNextSteps,
          draftComplaint: r.draftComplaint ?? null,
          toolNote: json.data.toolResult?.message ?? null,
        },
      ]);
    } catch {
      setError("Network error communicating with AI service.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmCustomerDraft(draft: DraftComplaint, idx: number) {
    setConfirmingIdx(idx);
    setError(null);
    try {
      const res = await fetch("/api/ai/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM_CUSTOMER_COMPLAINT",
          organizationId: draft.organizationId,
          branchId: draft.branchId ?? null,
          categoryId: draft.categoryId ?? null,
          title: draft.title,
          description: draft.description,
          confirmedByCustomer: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Failed to submit confirmed complaint.");
        return;
      }

      const createdId = json.data?.result?.data?.id;
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Your confirmed complaint has been submitted successfully.",
        },
      ]);
      if (createdId) {
        closeDrawer();
        router.replace(`/customer/complaints/${createdId}`);
      }
    } finally {
      setConfirmingIdx(null);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="navy"
        size="sm"
        onClick={openDrawer}
        className="group relative gap-2 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F97316] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F97316]" />
        </span>
        <Sparkles className="h-3.5 w-3.5 text-[#F97316] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
        <span>{title}</span>
      </Button>

      {rendered && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className={cn(
              "fixed inset-0 bg-[#0B1730]/45 backdrop-blur-xs transition-opacity duration-300 ease-out",
              visible ? "opacity-100" : "opacity-0"
            )}
            onClick={closeDrawer}
          />

          <div
            role="dialog"
            aria-label={title}
            className={cn(
              "relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
              visible
                ? "translate-x-0 scale-100 opacity-100"
                : "translate-x-full scale-[0.98] opacity-90"
            )}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-gradient-to-r from-[#F8FAFC] to-white px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1730] text-white shadow-sm">
                  <Bot className="h-5 w-5 text-[#F97316]" />
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#10B981]" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold text-[#0B1730]">{title}</h2>
                    <Badge
                      variant={aiMode === "LOCAL_FALLBACK" ? "neutral" : "default"}
                      className="text-[10px] px-2 py-0"
                    >
                      {aiMode === "LOCAL_FALLBACK" ? "Smart Local Mode" : "Gemini Ready"}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    Role-Authorized • Real Workspace Context
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close AI Copilot"
                className="rounded-lg p-1.5 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B1730] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 p-5">
              {turns.length === 0 && (
                <div className="space-y-4 animate-chat-message-in">
                  <div className="rounded-2xl border border-[#DBEAFE] bg-gradient-to-br from-[#EFF6FF] to-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                      Interactive Assistant Ready
                    </p>
                    <p className="mt-1 text-sm text-[#334155]">
                      Ask a question below or pick a quick prompt to analyze live data,
                      track complaints, or draft actions safely.
                    </p>
                  </div>

                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Suggested Prompts
                  </p>
                  <div className="space-y-2">
                    {SUGGESTED_PROMPTS[agentType].map((p, idx) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        style={{ animationDelay: `${idx * 60}ms` }}
                        className="animate-chat-message-in w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-left text-xs font-medium text-[#0B1730] transition-all duration-150 hover:translate-x-1 hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {turns.map((t, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "animate-chat-message-in",
                    t.role === "user"
                      ? "ml-auto max-w-[85%] rounded-2xl bg-[#2563EB] px-4 py-3 text-sm text-white shadow-xs"
                      : "mr-auto max-w-[92%] space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#0B1730]"
                  )}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{t.content}</p>

                  {t.verifiedFacts && t.verifiedFacts.length > 0 && (
                    <div className="rounded-xl border border-[#BFDBFE] bg-white p-3 space-y-1">
                      <Badge variant="default" className="text-[10px]">
                        Verified Facts
                      </Badge>
                      <ul className="space-y-1 text-xs text-[#334155]">
                        {t.verifiedFacts.map((f) => (
                          <li key={f}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {t.hypotheses && t.hypotheses.length > 0 && (
                    <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3 space-y-1">
                      <Badge variant="accent" className="text-[10px]">
                        AI Hypotheses
                      </Badge>
                      <ul className="space-y-1 text-xs text-[#334155]">
                        {t.hypotheses.map((h) => (
                          <li key={h}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {t.recommendedNextSteps && t.recommendedNextSteps.length > 0 && (
                    <div className="space-y-1 text-xs text-[#475569]">
                      <p className="font-bold text-[#0B1730]">Recommended Next Steps:</p>
                      {t.recommendedNextSteps.map((s) => (
                        <p key={s}>→ {s}</p>
                      ))}
                    </div>
                  )}

                  {t.toolNote && (
                    <p className="rounded-lg bg-[#0B1730] px-3 py-2 text-xs text-white">
                      {t.toolNote}
                    </p>
                  )}

                  {t.draftComplaint && (
                    <div className="rounded-xl border border-[#FED7AA] bg-white p-3.5 space-y-2">
                      <p className="text-xs font-bold uppercase text-[#C2410C]">
                        Confirmation Required Before Submitting
                      </p>
                      <p className="text-xs font-bold text-[#0B1730]">
                        {t.draftComplaint.title}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {t.draftComplaint.description}
                      </p>
                      <Button
                        size="sm"
                        variant="accent"
                        disabled={confirmingIdx === idx}
                        onClick={() => confirmCustomerDraft(t.draftComplaint!, idx)}
                        className="w-full"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {confirmingIdx === idx
                          ? "Submitting..."
                          : "Confirm & Submit Complaint"}
                      </Button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="animate-chat-message-in mr-auto flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-medium text-[#64748B]">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB]" />
                  </span>
                  <span>Analyzing authorized ResolveX data...</span>
                </div>
              )}

              {error && (
                <div className="animate-chat-message-in rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
                  {error}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 p-4"
            >
              <Input
                ref={inputRef}
                placeholder="Ask your ResolveX AI Agent..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
