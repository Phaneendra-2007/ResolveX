import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Building,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  MessageSquareHeart,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Truck,
  HeartPulse,
  ShoppingBag,
  Cpu,
} from "lucide-react";
import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";
import { AiAgentsShowcase } from "@/components/public/ai-agents-showcase";
import { FaqAccordion } from "@/components/public/faq-accordion";
import { ContactForm } from "@/components/public/contact-form";
import { LoginForm } from "@/components/auth/login-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Guided Intake & Confirmation",
    desc: "Customers submit via web/mobile form or the Customer AI Agent—which asks clarifying questions and always confirms before filing.",
    icon: MessageSquareHeart,
  },
  {
    step: "02",
    title: "Smart Triage & SLA Routing",
    desc: "Gemini AI classifies category, sentiment, urgency, and duplicates, routing tickets to the exact branch and department under active SLAs.",
    icon: Clock,
  },
  {
    step: "03",
    title: "Resolution & CSAT Loop",
    desc: "Operational staff resolve faster with AI reply drafts, internal notes, and live customer status tracking plus satisfaction ratings.",
    icon: CheckCircle2,
  },
  {
    step: "04",
    title: "Prevention Intelligence",
    desc: "Recurring patterns surface root-cause hypotheses vs. verified facts, turn into approved Prevention Plans, and track repeat-rate drops.",
    icon: TrendingDown,
  },
];

const KEY_FEATURES = [
  {
    title: "Three Focused Modules",
    desc: "Purpose-built Super Admin, Business Admin, and Customer portals—no bloated manager/employee dashboard sprawl.",
    icon: Layers,
  },
  {
    title: "Branch & Department RBAC",
    desc: "Model real multi-location teams inside Business Admin with granular role permissions and workload visibility.",
    icon: Building,
  },
  {
    title: "SLA Breach Radar",
    desc: "Automatic response and resolution deadlines per priority with real-time escalation and AI risk alerts.",
    icon: Radar,
  },
  {
    title: "Facts vs. Hypotheses",
    desc: "Prevention Intelligence explicitly separates verified PostgreSQL facts from AI-generated root-cause hypotheses.",
    icon: BrainCircuit,
  },
  {
    title: "3-Level AI Autonomy",
    desc: "Auto-analyze (L1), configurable ops automation (L2), and mandatory human sign-off for sensitive actions (L3).",
    icon: Lock,
  },
  {
    title: "Unlimited Free Access",
    desc: "Track CSAT, NPS, resolution velocity, and Gemini AI insights across unlimited branches—100% free of cost.",
    icon: BarChart3,
  },
];

const INDUSTRIES = [
  {
    name: "E-Commerce & Logistics",
    issue: "Repeated late-evening express delays at regional dispatch hubs.",
    outcome: "Detect hub bottlenecks early, rebalance courier windows, and cut repeat delay tickets.",
    icon: Truck,
  },
  {
    name: "Healthcare & Clinics",
    issue: "Patient wait-time spikes and billing clarity complaints across clinics.",
    outcome: "Protect sensitive records with strict tenant/ownership isolation and fast triage.",
    icon: HeartPulse,
  },
  {
    name: "Retail & Hospitality",
    issue: "Branch-level service inconsistencies and damaged order fulfillment.",
    outcome: "Compare branch CSAT side-by-side and launch standardized preventive checklists.",
    icon: ShoppingBag,
  },
  {
    name: "SaaS & FinTech",
    issue: "Recurring onboarding friction, invoice confusion, and high-urgency outages.",
    outcome: "Duplicate clustering merges incident noise and drafts verified customer updates.",
    icon: Cpu,
  },
];

const PREVENTION_LOOP = [
  "1. Detect repeated 'Delayed Delivery' pattern",
  "2. Analyze historical tickets across branches",
  "3. Separate verified facts from root-cause hypotheses",
  "4. Generate evidence-backed recommendations",
  "5. Draft structured Prevention Plan",
  "6. Request Business Admin approval (Level-3 gate)",
  "7. Create authorized operational tasks",
  "8. Track task completion by branch/dept",
  "9. Measure post-plan complaint frequency drop",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B1730]">
      <PublicNavbar />

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-gradient-to-b from-white via-[#F8FAFC] to-[#EFF6FF]/40 py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="accent" className="px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                AI Complaint Resolution & Prevention SaaS
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#0B1730] sm:text-5xl lg:leading-[1.12]">
                ResolveX{" "}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#F97316] bg-clip-text text-transparent">
                  Complaint &amp; Prevention Platform
                </span>
              </h1>

              <div className="max-w-xl space-y-2 text-base leading-relaxed text-[#475569] sm:text-lg">
                <p>
                  Receive, route, and resolve customer complaints across branches and
                  departments in one unified workspace.
                </p>
                <p>
                  Identify recurring root causes with Gemini AI to stop similar issues
                  from happening again.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/register?type=BUSINESS">
                  <Button variant="accent" size="lg" className="w-full sm:w-auto">
                    Create Business Account
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register?type=CUSTOMER">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Customer Sign Up
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                  Strict Tenant Isolation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                  Human-Approved Level-3 AI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrendingDown className="h-4 w-4 text-[#F97316]" />
                  Root-Cause Prevention Loop
                </span>
              </div>
            </div>

            {/* Right Hero Login Menu */}
            <div className="lg:col-span-6 lg:pl-6">
              <LoginForm variant="hero" />
            </div>
          </div>
        </section>

        {/* 2. PRODUCT INTRODUCTION */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-4">
            <Badge variant="default">Why ResolveX</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730] sm:text-4xl">
              Ticketing tools close tickets. ResolveX eliminates their root causes.
            </h2>
            <p className="text-base leading-relaxed text-[#475569]">
              Most support desks treat every complaint as an isolated event—leaving branches
              and departments repeating the same costly mistakes month after month. ResolveX
              connects customer intake, SLA execution, satisfaction analytics, and Gemini AI
              pattern discovery in one governed SaaS platform.
            </p>
          </div>
        </section>

        {/* 3. HOW RESOLVEX WORKS */}
        <section id="how-it-works" className="border-y border-[#E2E8F0] bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <Badge variant="accent">How ResolveX Works</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
                From customer frustration to verified prevention in four stages
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-sm font-bold text-[#F97316]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0B1730]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. KEY FEATURES */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <Badge variant="default">Platform Capabilities</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
              Engineered for operational clarity and enterprise security
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {KEY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] mb-4">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-bold text-[#0B1730]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. THREE AI AGENT CAPABILITIES */}
        <section id="ai-agents" className="border-y border-[#E2E8F0] bg-[#F1F5F9]/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
              <Badge variant="navy">Centralized Gemini AI Ecosystem</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
                Three role-specific AI agents. One governed engine.
              </h2>
              <p className="text-sm text-[#475569] sm:text-base">
                Every prompt passes through server-side permission checks, rate limits,
                usage tracking, and structured Zod validation.
              </p>
            </div>

            <AiAgentsShowcase />
          </div>
        </section>

        {/* 6. PREVENTION INTELLIGENCE FEATURE SPOTLIGHT */}
        <section id="prevention" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-10 rounded-3xl bg-[#0B1730] p-8 text-white sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-6">
              <Badge variant="accent">Signature Feature</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Prevention Intelligence Center
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                When repeated issues like delayed deliveries emerge, ResolveX does not stop
                at apologizing to individual customers. It runs a transparent 9-step
                prevention loop with full Business Admin oversight.
              </p>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-200">
                <strong className="text-[#F97316]">Fact vs. Hypothesis Standard:</strong>{" "}
                Verified complaint counts, branches, and SLA breaches are always labeled
                separately from AI root-cause hypotheses so leaders make evidence-backed
                decisions.
              </div>
              <Link href="/register?type=BUSINESS" className="inline-block pt-2">
                <Button variant="accent" size="lg">
                  Launch Your Prevention Center
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-6">
              {PREVENTION_LOOP.map((step) => (
                <div
                  key={step}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-medium text-slate-100"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. INDUSTRY USE CASES */}
        <section className="border-y border-[#E2E8F0] bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <Badge variant="default">Industry Use Cases</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
                Built for multi-branch service teams across industries
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {INDUSTRIES.map((ind) => {
                const Icon = ind.icon;
                return (
                  <div
                    key={ind.name}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6"
                  >
                    <Icon className="h-6 w-6 text-[#F97316] mb-3" />
                    <h3 className="text-base font-bold text-[#0B1730]">{ind.name}</h3>
                    <p className="mt-2 text-xs font-semibold text-[#DC2626]">
                      Problem: {ind.issue}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                      {ind.outcome}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. FREE ACCESS CALLOUT */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl rounded-3xl border border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] to-white p-8 text-center space-y-4 sm:p-10">
            <Badge variant="accent">100% Free of Cost</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
              Every module &amp; Prevention Intelligence included — free
            </h2>
            <p className="text-sm leading-relaxed text-[#475569] sm:text-base">
              No subscriptions, no trial expirations, and no paywalled branches or AI tools.
              Create your business workspace or customer account in seconds.
            </p>
            <div className="pt-2">
              <Link href="/register?type=BUSINESS">
                <Button variant="accent" size="lg">
                  Create Free Business Workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* 9. FAQS */}
        <section id="faqs" className="border-y border-[#E2E8F0] bg-white py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-3 mb-10">
              <Badge variant="default">FAQs</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
                Frequently asked questions
              </h2>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* 10. CONTACT */}
        <section id="contact" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-12 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <Badge variant="accent">Contact & Pilot Onboarding</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0B1730]">
                Ready to prevent recurring complaints?
              </h2>
              <p className="text-sm leading-relaxed text-[#475569]">
                Reach out for multi-branch onboarding or AI governance questions—or create
                your free business workspace right away.
              </p>
              <div className="space-y-2 pt-2 text-sm text-[#0B1730]">
                <p>• Real PostgreSQL multi-tenant workspace</p>
                <p>• Guided Business Admin onboarding wizard</p>
                <p>• Dedicated Super Admin, Business Admin & Customer portals</p>
              </div>
            </div>
            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
