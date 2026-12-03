"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, Building2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const INDUSTRIES = [
  "E-Commerce & Delivery",
  "Healthcare & Clinics",
  "Retail & Hospitality",
  "SaaS & Technology",
  "Financial Services",
  "Other",
];

export function RegisterForm({ initialType = "BUSINESS" }: { initialType?: string }) {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"BUSINESS" | "CUSTOMER">(
    initialType.toUpperCase() === "CUSTOMER" ? "CUSTOMER" : "BUSINESS"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload =
        accountType === "BUSINESS"
          ? {
              accountType: "BUSINESS",
              name,
              email,
              password,
              phone: phone || undefined,
              businessName,
              industry,
              website: website || "",
            }
          : {
              accountType: "CUSTOMER",
              name,
              email,
              password,
              phone: phone || undefined,
            };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const fieldDetails = data?.error?.details
          ? Object.entries(data.error.details as Record<string, string[]>)
              .map(([k, v]) => `${k}: ${v.join(", ")}`)
              .join(" | ")
          : "";
        setError(
          fieldDetails
            ? `${data?.error?.message}: ${fieldDetails}`
            : data?.error?.message ?? "Registration failed. Please check your entries."
        );
        return;
      }

      const loginResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (loginResult?.error) {
        router.push("/login");
        return;
      }

      router.replace(
        accountType === "BUSINESS" ? "/business/onboarding" : "/customer"
      );
    } catch {
      setError("Network or server error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-lg border-[#E2E8F0] shadow-lg">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl font-extrabold">Create Your ResolveX Account</CardTitle>
        <CardDescription>
          Choose whether you are onboarding a business or signing up as a customer.
        </CardDescription>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setAccountType("BUSINESS")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer",
              accountType === "BUSINESS"
                ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
            )}
          >
            <Building2 className="h-4 w-4" />
            Business Admin
          </button>
          <button
            type="button"
            onClick={() => setAccountType("CUSTOMER")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer",
              accountType === "CUSTOMER"
                ? "border-[#F97316] bg-[#FFF7ED] text-[#C2410C]"
                : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
            )}
          >
            <UserCheck className="h-4 w-4" />
            Customer Portal
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input
                id="reg-name"
                placeholder="Maya Patel"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Phone (optional)</Label>
              <Input
                id="reg-phone"
                placeholder="+1 555-0142"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Email Address</Label>
            <Input
              id="reg-email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password (min 8 characters)</Label>
            <Input
              id="reg-password"
              type="password"
              minLength={8}
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {accountType === "BUSINESS" && (
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Free Business Workspace Setup
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="reg-biz-name">Business Name</Label>
                <Input
                  id="reg-biz-name"
                  placeholder="SwiftCart Logistics"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-industry">Industry</Label>
                  <Select
                    id="reg-industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-website">Website (optional)</Label>
                  <Input
                    id="reg-website"
                    type="url"
                    placeholder="https://example.com"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant={accountType === "BUSINESS" ? "default" : "accent"}
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading
              ? "Creating account..."
              : accountType === "BUSINESS"
              ? "Create Free Business Workspace"
              : "Create Customer Account"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-center text-sm text-[#475569]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
