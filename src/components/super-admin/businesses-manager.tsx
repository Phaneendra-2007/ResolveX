"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, ShieldBan, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface BusinessRow {
  id: string;
  name: string;
  slug: string;
  industry: string;
  status: "ACTIVE" | "SUSPENDED";
  branchesCount: number;
  membersCount: number;
  complaintsCount: number;
}

export function BusinessesManager({
  initialBusinesses,
}: {
  initialBusinesses: BusinessRow[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [businesses, setBusinesses] = useState(initialBusinesses);
  const [showCreate, setShowCreate] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [industry, setIndustry] = useState("E-Commerce & Delivery");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create");
    setError(null);
    try {
      const res = await fetch("/api/super-admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          industry,
          ownerName,
          ownerEmail,
          ownerPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error?.message ?? "Failed to create business");
        return;
      }
      const createdOrg = data?.data?.organization;
      if (createdOrg) {
        setBusinesses((prev) => [
          {
            id: createdOrg.id,
            name: createdOrg.name,
            slug: createdOrg.slug,
            industry: createdOrg.industry,
            status: createdOrg.status ?? "ACTIVE",
            branchesCount: 1,
            membersCount: 1,
            complaintsCount: 0,
          },
          ...prev,
        ]);
      }
      setShowCreate(false);
      setBusinessName("");
      setOwnerName("");
      setOwnerEmail("");
      setOwnerPassword("");
      startTransition(() => router.refresh());
    } catch {
      setError("Network error creating business.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleStatus(id: string, nextStatus: "ACTIVE" | "SUSPENDED") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/super-admin/businesses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setBusinesses((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: nextStatus } : b))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Business Management
          </h1>
          <p className="text-sm text-[#475569]">
            Provision new free tenant workspaces, inspect operational scale, and control
            account status.
          </p>
        </div>
        <Button onClick={() => setShowCreate((s) => !s)} variant="accent">
          <Plus className="h-4 w-4" />
          Register Business
        </Button>
      </div>

      {showCreate && (
        <Card className="border-[#2563EB]/30">
          <CardHeader>
            <CardTitle>Provision New Business Tenant</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Business Name</Label>
                <Input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Industry</Label>
                <Input
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Owner Name</Label>
                <Input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Owner Email</Label>
                <Input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Initial Password</Label>
                <Input
                  type="password"
                  minLength={8}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p className="sm:col-span-2 text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busyId === "create"}>
                  {busyId === "create" ? "Provisioning..." : "Create Tenant"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                  <th className="px-6 py-3.5 font-semibold">Organization</th>
                  <th className="px-4 py-3.5 font-semibold">Industry</th>
                  <th className="px-4 py-3.5 font-semibold">Scale</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {businesses.map((biz) => (
                  <tr key={biz.id}>
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#0B1730]">{biz.name}</p>
                      <p className="font-mono text-xs text-[#64748B]">/{biz.slug}</p>
                    </td>
                    <td className="px-4 py-4 text-[#475569]">{biz.industry}</td>
                    <td className="px-4 py-4 text-xs text-[#475569]">
                      {biz.branchesCount} branches • {biz.membersCount} staff •{" "}
                      {biz.complaintsCount} tickets
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant={
                          biz.status === "ACTIVE" ? "success" : "destructive"
                        }
                      >
                        {biz.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {biz.status === "SUSPENDED" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === biz.id}
                          onClick={() => toggleStatus(biz.id, "ACTIVE")}
                        >
                          <CheckCircle className="h-3.5 w-3.5 text-[#059669]" />
                          Activate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === biz.id}
                          onClick={() => toggleStatus(biz.id, "SUSPENDED")}
                        >
                          <ShieldBan className="h-3.5 w-3.5 text-[#DC2626]" />
                          Suspend
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
