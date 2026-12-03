"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function OnboardingWizard({
  organizationName,
  initialSupportEmail,
}: {
  organizationName: string;
  initialSupportEmail: string;
}) {
  const router = useRouter();
  const [supportEmail, setSupportEmail] = useState(initialSupportEmail);
  const [timezone, setTimezone] = useState("UTC");
  const [branchName, setBranchName] = useState("Main Operations Hub");
  const [branchCode, setBranchCode] = useState("MAIN");
  const [branchCity, setBranchCity] = useState("");
  const [departmentName, setDepartmentName] = useState("Customer Resolution");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/business/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supportEmail,
          timezone,
          branchName,
          branchCode,
          branchCity: branchCity || undefined,
          departmentName: departmentName || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Could not complete onboarding.");
        return;
      }
      router.replace("/business");
    } catch {
      setError("Network error completing onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
          <Rocket className="h-4 w-4" />
          Business Onboarding Wizard
        </div>
        <CardTitle className="text-2xl font-extrabold">
          Configure {organizationName}
        </CardTitle>
        <CardDescription>
          Confirm your primary support contact, operational branch, and intake department.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleComplete} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Support Email</Label>
              <Input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Default Timezone</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="America/New_York"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Primary Branch Name</Label>
              <Input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Branch Code</Label>
              <Input
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>City (optional)</Label>
              <Input
                value={branchCity}
                onChange={(e) => setBranchCity(e.target.value)}
                placeholder="Chicago"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Primary Department</Label>
              <Input
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DC2626]">{error}</p>
          )}

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={saving}>
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Completing Setup..." : "Complete Setup & Enter Dashboard"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
