"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Layers, Plus, Save, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface OrganizationManagerProps {
  organization: { id: string; name: string; industry: string; slug: string };
  profile: {
    description: string | null;
    supportEmail: string | null;
    website: string | null;
    timezone: string;
  } | null;
  branches: Array<{ id: string; name: string; code: string; city: string | null; isActive: boolean }>;
  departments: Array<{ id: string; name: string; branchName: string | null; isActive: boolean }>;
  members: Array<{
    id: string;
    name: string;
    email: string;
    roleCode: string;
    branchName: string | null;
    departmentName: string | null;
    status: string;
  }>;
}

export function OrganizationManager({
  organization,
  profile,
  branches,
  departments,
  members,
}: OrganizationManagerProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [branchList, setBranchList] = useState(branches);
  const [deptList, setDeptList] = useState(departments);
  const [memberList, setMemberList] = useState(members);
  const [orgName, setOrgName] = useState(organization.name);
  const [industry, setIndustry] = useState(organization.industry);
  const [description, setDescription] = useState(profile?.description ?? "");
  const [supportEmail, setSupportEmail] = useState(profile?.supportEmail ?? "");
  const [website, setWebsite] = useState(profile?.website ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");

  const [branchName, setBranchName] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [branchCity, setBranchCity] = useState("");

  const [deptName, setDeptName] = useState("");
  const [deptBranchId, setDeptBranchId] = useState("");

  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [memberRole, setMemberRole] = useState("OPS_STAFF");
  const [memberBranchId, setMemberBranchId] = useState("");
  const [memberDeptId, setMemberDeptId] = useState("");
  const [memberTitle, setMemberTitle] = useState("");

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"profile" | "branch" | "department" | "member" | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setBusyAction("profile");
    try {
      const res = await fetch("/api/business/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: orgName,
          industry,
          description,
          supportEmail,
          website,
          timezone,
        }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Failed to update profile");
      else {
        setNotice("Business profile updated.");
        startTransition(() => router.refresh());
      }
    } catch {
      setError("Network error while updating profile.");
    } finally {
      setBusyAction(null);
    }
  }

  async function addBranch(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setBusyAction("branch");
    try {
      const res = await fetch("/api/business/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: branchName,
          code: branchCode,
          city: branchCity || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Failed to add branch");
      else {
        const createdBranch = json?.data?.branch ?? json?.branch;
        if (createdBranch) {
          setBranchList((prev) => [
            ...prev,
            {
              id: createdBranch.id,
              name: createdBranch.name,
              code: createdBranch.code,
              city: createdBranch.city ?? null,
              isActive: createdBranch.isActive ?? true,
            },
          ]);
        }
        setBranchName("");
        setBranchCode("");
        setBranchCity("");
        setNotice("Branch added.");
        startTransition(() => router.refresh());
      }
    } catch {
      setError("Network error while adding branch.");
    } finally {
      setBusyAction(null);
    }
  }

  async function addDepartment(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setBusyAction("department");
    try {
      const res = await fetch("/api/business/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: deptName,
          branchId: deptBranchId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Failed to add department");
      else {
        const createdDept = json?.data?.department ?? json?.department;
        if (createdDept) {
          setDeptList((prev) => [
            ...prev,
            {
              id: createdDept.id,
              name: createdDept.name,
              branchName: createdDept.branch?.name ?? null,
              isActive: createdDept.isActive ?? true,
            },
          ]);
        }
        setDeptName("");
        setNotice("Department created.");
        startTransition(() => router.refresh());
      }
    } catch {
      setError("Network error while adding department.");
    } finally {
      setBusyAction(null);
    }
  }

  async function addTeamMember(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setBusyAction("member");
    try {
      const res = await fetch("/api/business/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: memberName,
          email: memberEmail,
          password: memberPassword,
          roleCode: memberRole,
          branchId: memberBranchId || null,
          departmentId: memberDeptId || null,
          jobTitle: memberTitle || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Failed to add team member");
      else {
        const createdMember = json?.data?.member ?? json?.member;
        if (createdMember) {
          setMemberList((prev) => [
            ...prev,
            {
              id: createdMember.id,
              name: createdMember.user?.name ?? memberName,
              email: createdMember.user?.email ?? memberEmail,
              roleCode: createdMember.role?.code ?? memberRole,
              branchName: createdMember.branch?.name ?? null,
              departmentName: createdMember.department?.name ?? null,
              status: createdMember.status ?? "ACTIVE",
            },
          ]);
        }
        setMemberName("");
        setMemberEmail("");
        setMemberPassword("");
        setMemberTitle("");
        setNotice("Operational team member added.");
        startTransition(() => router.refresh());
      }
    } catch {
      setError("Network error while adding team member.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Business Profile, Branches & Operational Team
        </h1>
        <p className="text-sm text-[#475569]">
          Manage your organization structure and RBAC permissions inside one unified
          Business Admin workspace.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#047857]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Business Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-[#2563EB]" />
            Business Profile
          </CardTitle>
          <CardDescription>
            Public intake slug: <code className="font-mono">{organization.slug}</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Business Name</Label>
              <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Industry</Label>
              <Input value={industry} onChange={(e) => setIndustry(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Support Email</Label>
              <Input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Website</Label>
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={busyAction === "profile"}>
                <Save className="h-4 w-4" />
                {busyAction === "profile" ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Branches & Departments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-[#F97316]" />
              Branches ({branchList.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {branchList.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-bold text-[#0B1730]">{b.name}</span>{" "}
                    <span className="font-mono text-xs text-[#64748B]">({b.code})</span>
                    {b.city && (
                      <p className="text-xs text-[#64748B]">{b.city}</p>
                    )}
                  </div>
                  <Badge variant={b.isActive ? "success" : "neutral"}>
                    {b.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              ))}
            </div>

            <form onSubmit={addBranch} className="grid gap-2 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3">
              <Input
                placeholder="Branch Name"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                required
              />
              <Input
                placeholder="Code (e.g. WEST)"
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                required
              />
              <Input
                placeholder="City"
                value={branchCity}
                onChange={(e) => setBranchCity(e.target.value)}
              />
              <Button type="submit" size="sm" className="sm:col-span-3" disabled={busyAction === "branch"}>
                <Plus className="h-4 w-4" />
                {busyAction === "branch" ? "Adding..." : "Add Branch"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-[#2563EB]" />
              Departments ({deptList.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {deptList.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#0B1730]">{d.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {d.branchName ?? "All Branches"}
                    </p>
                  </div>
                  <Badge variant={d.isActive ? "success" : "neutral"}>
                    {d.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              ))}
            </div>

            <form onSubmit={addDepartment} className="grid gap-2 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
              <Input
                placeholder="Department Name"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                required
              />
              <Select
                value={deptBranchId}
                onChange={(e) => setDeptBranchId(e.target.value)}
              >
                <option value="">All Branches</option>
                {branchList.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" size="sm" className="sm:col-span-2" disabled={busyAction === "department"}>
                <Plus className="h-4 w-4" />
                {busyAction === "department" ? "Adding..." : "Add Department"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Operational Team */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-[#2563EB]" />
            Operational Team Members ({memberList.length})
          </CardTitle>
          <CardDescription>
            Role permissions control complaint assignment, prevention approvals, and settings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
                  <th className="py-2 pr-4">Member</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Branch / Dept</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {memberList.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-[#0B1730]">{m.name}</p>
                      <p className="text-xs text-[#64748B]">{m.email}</p>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant="default">{m.roleCode}</Badge>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#475569]">
                      {m.branchName ?? "All"} • {m.departmentName ?? "All"}
                    </td>
                    <td className="py-2.5">
                      <Badge variant="success">{m.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={addTeamMember}
            className="grid gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3"
          >
            <Input
              placeholder="Full Name"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              required
            />
            <Input
              type="email"
              placeholder="Email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              required
            />
            <Input
              type="password"
              minLength={8}
              placeholder="Temp Password (8+ chars)"
              value={memberPassword}
              onChange={(e) => setMemberPassword(e.target.value)}
              required
            />
            <Select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
              <option value="ORG_ADMIN">Org Admin</option>
              <option value="OPS_LEAD">Ops Lead</option>
              <option value="OPS_STAFF">Ops Staff</option>
            </Select>
            <Select
              value={memberBranchId}
              onChange={(e) => setMemberBranchId(e.target.value)}
            >
              <option value="">Any Branch</option>
              {branchList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Select
              value={memberDeptId}
              onChange={(e) => setMemberDeptId(e.target.value)}
            >
              <option value="">Any Department</option>
              {deptList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Job Title (optional)"
              value={memberTitle}
              onChange={(e) => setMemberTitle(e.target.value)}
              className="sm:col-span-2"
            />
            <Button type="submit" variant="accent" disabled={busyAction === "member"}>
              <Plus className="h-4 w-4" />
              {busyAction === "member" ? "Adding..." : "Add Team Member"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
