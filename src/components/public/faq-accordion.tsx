"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "How does ResolveX prevent complaints instead of just closing tickets?",
    a: "ResolveX's Prevention Intelligence Center continuously clusters resolved and open complaints by branch, department, and product/service. It separates verified database facts from Gemini AI root-cause hypotheses, proposes an evidence-based Prevention Plan, routes it for Business Admin approval, tracks preventive tasks, and measures whether complaint frequency drops afterward.",
  },
  {
    q: "Do we need separate dashboards for managers or frontline staff?",
    a: "No. ResolveX intentionally keeps operations unified in three primary modules: Super Admin, Business Admin, and Customer. Inside Business Admin, granular RBAC permissions let you scope operational team members by branch, department, assignment rights, and approval privileges without fragmenting your workflows.",
  },
  {
    q: "How does ResolveX keep Gemini AI safe and prevent unauthorized actions?",
    a: "All Gemini calls run strictly server-side behind backend authorization and tenant-isolation checks. ResolveX enforces three autonomy levels: Level 1 (automatic classification & insights), Level 2 (configurable routing/reminders with idempotency protection), and Level 3 (mandatory human approval for sensitive actions like refunds, permission edits, or deletions). Gemini never receives direct SQL, shell, or arbitrary HTTP access.",
  },
  {
    q: "Does the Customer AI submit complaints automatically without asking?",
    a: "Never. The Customer AI Agent helps customers articulate issues, asks clarifying questions, and suggests categories, but it is strictly required to present a structured summary and obtain explicit customer confirmation before submitting.",
  },
  {
    q: "How is tenant and customer data isolated?",
    a: "Every complaint, branch, department, feedback record, and AI insight is scoped by organizationId and verified on the backend against the authenticated user's active membership. Customers can only access complaints they personally submitted.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="rounded-2xl border border-[#E2E8F0] bg-white transition-shadow hover:shadow-sm"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
            >
              <span className="text-base font-bold text-[#0B1730]">{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-5 w-5 shrink-0 text-[#475569] transition-transform duration-200",
                  isOpen && "rotate-180 text-[#2563EB]"
                )}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#F1F5F9] px-6 pb-5 pt-3 text-sm leading-relaxed text-[#475569]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
