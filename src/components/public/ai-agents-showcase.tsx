"use client";

import { useState } from "react";
import { Bot, Building2, ShieldAlert, UserCheck, Sparkles, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const AGENTS = [
  {
    id: "super-admin",
    name: "Super Admin AI Agent",
    role: "Platform Governance & Telemetry",
    icon: ShieldAlert,
    accent: "bg-[#0B1730] text-white",
    badge: "Privacy-Preserving Aggregates",
    description:
      "Answers natural-language platform questions using authorized real metrics while minimizing exposure to private customer PII.",
    prompts: [
      "Which businesses have the highest unresolved complaint rates this month?",
      "Identify unusual complaint spikes across industries in the last 14 days.",
      "Summarize Gemini API token usage and estimated cost by organization.",
    ],
    capabilities: [
      "Cross-tenant complaint & CSAT anomaly detection",
      "Declining satisfaction early-warning alerts",
      "Gemini usage & cost forecasting",
      "Executive platform summary generation",
    ],
  },
  {
    id: "business-admin",
    name: "Business Admin AI Agent",
    role: "15 Operational & Prevention Skills",
    icon: Building2,
    accent: "bg-[#2563EB] text-white",
    badge: "Levels 1–3 Controlled Autonomy",
    description:
      "Empowers operations teams with smart classification, SLA risk radar, professional response drafting, and root-cause discovery.",
    prompts: [
      "Summarize RX-1002, check duplicate tickets, and draft an empathetic response.",
      "Which branch is driving our SLA breaches this week and why?",
      "Generate a Prevention Plan for North Hub evening delivery delays.",
    ],
    capabilities: [
      "Classification, summarization, sentiment & urgency scoring",
      "Duplicate detection & department/assignee recommendations",
      "SLA breach risk forecasting & response drafting",
      "Root-cause clustering & preventive task proposals",
    ],
  },
  {
    id: "customer",
    name: "Customer AI Agent",
    role: "Guided Intake & Plain-Language Tracking",
    icon: UserCheck,
    accent: "bg-[#F97316] text-white",
    badge: "Mandatory Confirmation Gate",
    description:
      "Turns frustrating customer experiences into structured, actionable complaints—always confirming details with the customer before submitting.",
    prompts: [
      "My same-day order from North Hub never arrived yesterday.",
      "What does the latest update on my ticket RX-1001 mean?",
      "Help me draft a polite follow-up asking for a morning delivery window.",
    ],
    capabilities: [
      "Conversational complaint intake & clarifying questions",
      "Category suggestion & concise issue summarization",
      "Explicit customer confirmation before submission",
      "Plain-language explanations of verified status updates",
    ],
  },
];

export function AiAgentsShowcase() {
  const [activeId, setActiveId] = useState("business-admin");
  const active = AGENTS.find((a) => a.id === activeId) ?? AGENTS[1];
  const Icon = active.icon;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-center gap-3">
        {AGENTS.map((agent) => {
          const AgentIcon = agent.icon;
          const isSelected = agent.id === active.id;
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => setActiveId(agent.id)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-all cursor-pointer",
                isSelected
                  ? "border-[#2563EB] bg-white text-[#0B1730] shadow-md ring-2 ring-[#2563EB]/15"
                  : "border-[#E2E8F0] bg-white/70 text-[#475569] hover:bg-white hover:text-[#0B1730]"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg",
                  agent.accent
                )}
              >
                <AgentIcon className="h-4 w-4" />
              </span>
              <span>{agent.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl shadow-sm",
                active.accent
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xl font-extrabold text-[#0B1730]">{active.name}</h3>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {active.role}
              </p>
            </div>
            <Badge variant="accent" className="ml-auto">
              {active.badge}
            </Badge>
          </div>

          <p className="text-sm leading-relaxed text-[#475569]">{active.description}</p>

          <div className="grid gap-2.5 pt-2">
            {active.capabilities.map((cap) => (
              <div key={cap} className="flex items-start gap-2.5 text-sm text-[#0B1730]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <span>{cap}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1730]">
              <Bot className="h-4 w-4 text-[#2563EB]" />
              Authorized Gemini Prompt Examples
            </div>
            <Badge variant="default">
              <Sparkles className="h-3 w-3" />
              Tool-Verified
            </Badge>
          </div>

          <div className="space-y-3">
            {active.prompts.map((prompt) => (
              <div
                key={prompt}
                className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-sm text-[#0B1730] shadow-xs"
              >
                &ldquo;{prompt}&rdquo;
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-[#0B1730] p-3.5 text-xs text-slate-200">
            <strong className="text-[#F97316]">Guardrail:</strong> Powered by centralized{" "}
            <code className="font-mono text-white">AiAgentOrchestrator</code> +{" "}
            <code className="font-mono text-white">AiPermissionService</code>. Queries
            only real, role-authorized records.
          </div>
        </div>
      </div>
    </div>
  );
}
