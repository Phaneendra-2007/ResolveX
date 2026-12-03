import Link from "next/link";
import { ResolveXLogo } from "@/components/brand/resolvex-logo";

export function PublicFooter() {
  return (
    <footer className="bg-[#0B1730] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <ResolveXLogo href="/" size="md" inverted />
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              &ldquo;Don&apos;t just resolve complaints. Prevent them from happening again.&rdquo;
              ResolveX is an AI-powered smart complaint management, root-cause discovery,
              and prevention intelligence SaaS built for multi-branch operations.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  How ResolveX Works
                </a>
              </li>
              <li>
                <a href="#ai-agents" className="hover:text-white transition-colors">
                  Three AI Agents
                </a>
              </li>
              <li>
                <a href="#prevention" className="hover:text-white transition-colors">
                  Prevention Intelligence
                </a>
              </li>
              <li>
                <a href="#faqs" className="hover:text-white transition-colors">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Portals
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register?type=BUSINESS" className="hover:text-white transition-colors">
                  Business Registration
                </Link>
              </li>
              <li>
                <Link href="/register?type=CUSTOMER" className="hover:text-white transition-colors">
                  Customer Portal Sign Up
                </Link>
              </li>
              <li>
                <a href="#contact" className="hover:text-white transition-colors">
                  Contact Sales
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} ResolveX SaaS Platform. All rights reserved.</p>
          <p>Server-side Gemini AI • Strict Multi-Tenant Isolation • Built for Accountability</p>
        </div>
      </div>
    </footer>
  );
}
