"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const PILOT_ACCOUNTS = [
  { label: "Business Admin", email: "admin@swiftcart.io", pass: "Business#2026!" },
  { label: "Super Admin", email: "superadmin@resolvex.io", pass: "ResolveX#Admin2026!" },
  { label: "Customer", email: "alice@customer.io", pass: "Customer#2026!" },
];

export function LoginForm({
  callbackUrl,
  variant = "default",
}: {
  callbackUrl?: string;
  variant?: "default" | "hero";
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signIn("credentials", {
        identifier,
        email: identifier,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email/name or password, or your account is inactive.");
        setLoading(false);
        return;
      }

      if (callbackUrl) {
        router.replace(callbackUrl);
        return;
      }

      // Route directly using session to avoid an extra server redirect hop
      const sessionRes = await fetch("/api/auth/session");
      const session = await sessionRes.json();
      const user = session?.user;

      if (user?.platformRole === "SUPER_ADMIN") {
        router.replace("/super-admin");
      } else if (user?.activeOrganizationId) {
        router.replace("/business");
      } else {
        router.replace("/customer");
      }
    } catch {
      setError("Authentication service error. Please verify your database connection.");
      setLoading(false);
    }
  }

  return (
    <Card
      className={
        variant === "hero"
          ? "w-full border-[#CBD5E1]/90 shadow-xl shadow-[#0B1730]/5"
          : "w-full max-w-md border-[#E2E8F0] shadow-lg"
      }
    >
      <CardHeader className="space-y-1 pb-3">
        <div className="mb-1 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
          <KeyRound className="h-4 w-4" />
        </div>
        <CardTitle className={variant === "hero" ? "text-xl font-extrabold" : "text-2xl font-extrabold"}>
          {variant === "hero" ? "Business & Account Sign In" : "Sign in to ResolveX"}
        </CardTitle>
        <CardDescription>
          Enter your email or name and password to access your account.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor={`login-id-${variant}`}>Email or Name</Label>
            <Input
              id={`login-id-${variant}`}
              type="text"
              autoComplete="username"
              placeholder="admin@swiftcart.io or Maya Patel"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`login-pass-${variant}`}>Password</Label>
            <Input
              id={`login-pass-${variant}`}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <Button type="submit" variant="default" size="lg" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in to Account"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#475569]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            Quick Demo Fill
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PILOT_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setIdentifier(acc.email);
                  setPassword(acc.pass);
                }}
                className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1730] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-[#475569]">
          New business?{" "}
          <Link href="/register?type=BUSINESS" className="font-semibold text-[#2563EB] hover:underline">
            Create free business account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
