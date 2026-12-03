"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SlaRule {
  id: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  firstResponseMinutes: number;
  resolutionMinutes: number;
  escalationThresholdPct: number;
}

interface CategoryItem {
  id: string;
  name: string;
  defaultPriority: string;
  departmentName: string | null;
}

export function BusinessSettingsManager({
  initialSlas,
  categories,
  departments,
  aiConfig,
}: {
  initialSlas: SlaRule[];
  categories: CategoryItem[];
  departments: Array<{ id: string; name: string }>;
  aiConfig: {
    autonomyLevel: number;
    autoClassify: boolean;
    autoRoute: boolean;
    autoDraftReply: boolean;
    customToneInstructions: string;
  };
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [slas, setSlas] = useState(initialSlas);
  const [categoryList, setCategoryList] = useState(categories);
  const [catName, setCatName] = useState("");
  const [catPriority, setCatPriority] = useState("MEDIUM");
  const [catDeptId, setCatDeptId] = useState("");

  const [autonomyLevel, setAutonomyLevel] = useState(aiConfig.autonomyLevel);
  const [autoClassify, setAutoClassify] = useState(aiConfig.autoClassify);
  const [autoRoute, setAutoRoute] = useState(aiConfig.autoRoute);
  const [autoDraftReply, setAutoDraftReply] = useState(aiConfig.autoDraftReply);
  const [toneInstructions, setToneInstructions] = useState(
    aiConfig.customToneInstructions
  );

  const [busySection, setBusySection] = useState<"ai" | "sla" | "category" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveSlas() {
    setBusySection("sla");
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/business/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slaRules: slas }),
      });
      if (res.ok) {
        setMessage("SLA thresholds saved.");
        startTransition(() => router.refresh());
      } else {
        setError("Unable to update SLA configuration.");
      }
    } finally {
      setBusySection(null);
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    setBusySection("category");
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/business/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newCategory: {
            name: trimmed,
            defaultPriority: catPriority,
            defaultDepartmentId: catDeptId || null,
          },
        }),
      });
      if (res.ok) {
        const deptName = departments.find((d) => d.id === catDeptId)?.name ?? null;
        setCategoryList((prev) => {
          const existingIdx = prev.findIndex(
            (c) => c.name.toLowerCase() === trimmed.toLowerCase()
          );
          if (existingIdx >= 0) {
            return prev.map((c, idx) =>
              idx === existingIdx ? { ...c, defaultPriority: catPriority, departmentName: deptName } : c
            );
          }
          return [
            ...prev,
            {
              id: `cat-${Date.now()}`,
              name: trimmed,
              defaultPriority: catPriority,
              departmentName: deptName,
            },
          ];
        });
        setCatName("");
        setMessage("Complaint category added.");
        startTransition(() => router.refresh());
      } else {
        setError("Unable to add category.");
      }
    } finally {
      setBusySection(null);
    }
  }

  async function saveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    setBusySection("ai");
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/business/ai-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autonomyLevel,
          autoClassify,
          autoRoute,
          autoDraftReply,
          customToneInstructions: toneInstructions || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) setError(json?.error?.message ?? "Unable to save AI settings.");
      else {
        setMessage("AI Autonomy configuration saved.");
        startTransition(() => router.refresh());
      }
    } finally {
      setBusySection(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Settings, SLAs &amp; AI Autonomy
        </h1>
        <p className="text-sm text-[#475569]">
          Configure SLAs, complaint categories, and Business Admin AI autonomy levels.
          All features are included free of cost.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-sm font-medium text-[#1D4ED8]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Business AI Autonomy Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-[#F97316]" />
            Business Admin AI Autonomy Settings
          </CardTitle>
          <CardDescription>
            Level 3 actions (refunds, deletions, permission edits) ALWAYS require human
            approval regardless of automation settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveAiConfig} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Autonomy Mode</Label>
              <Select
                value={String(autonomyLevel)}
                onChange={(e) => setAutonomyLevel(Number(e.target.value))}
              >
                <option value="1">
                  Level 1 — Advisory Only (Classification, Insights, Drafts)
                </option>
                <option value="2">
                  Level 2 — Configurable Automation (Assignment, SLA Escalations, Tasks)
                </option>
              </Select>
            </div>

            <div className="flex flex-wrap gap-5 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoClassify}
                  onChange={(e) => setAutoClassify(e.target.checked)}
                />
                Auto-classify new complaints
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoRoute}
                  onChange={(e) => setAutoRoute(e.target.checked)}
                />
                Allow Level-2 assignment routing
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoDraftReply}
                  onChange={(e) => setAutoDraftReply(e.target.checked)}
                />
                Auto-draft customer replies
              </label>
            </div>

            <div className="space-y-1.5">
              <Label>Brand Voice &amp; Tone Instructions (optional)</Label>
              <Textarea
                value={toneInstructions}
                onChange={(e) => setToneInstructions(e.target.value)}
                placeholder="e.g., Empathetic, concise, avoid promising refunds without approval..."
              />
            </div>

            <Button type="submit" disabled={busySection === "ai"}>
              <Save className="h-4 w-4" />
              {busySection === "ai" ? "Saving..." : "Save AI Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* SLA Rules */}
      <Card>
        <CardHeader>
          <CardTitle>SLA Configuration</CardTitle>
          <CardDescription>
            Response and resolution targets in minutes per complaint priority
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {slas.map((rule, idx) => (
              <div
                key={rule.id}
                className="rounded-xl border border-[#E2E8F0] p-4 space-y-3"
              >
                <Badge
                  variant={
                    rule.priority === "URGENT"
                      ? "destructive"
                      : rule.priority === "HIGH"
                      ? "warning"
                      : "neutral"
                  }
                >
                  {rule.priority}
                </Badge>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">First Response (min)</Label>
                    <Input
                      type="number"
                      min={5}
                      value={rule.firstResponseMinutes}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSlas((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, firstResponseMinutes: val } : s
                          )
                        );
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Resolution (min)</Label>
                    <Input
                      type="number"
                      min={15}
                      value={rule.resolutionMinutes}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSlas((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, resolutionMinutes: val } : s
                          )
                        );
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Button onClick={saveSlas} disabled={busySection === "sla"}>
            <Save className="h-4 w-4" />
            {busySection === "sla" ? "Saving..." : "Save SLA Rules"}
          </Button>
        </CardContent>
      </Card>

      {/* Complaint Categories */}
      <Card>
        <CardHeader>
          <CardTitle>Complaint Categories</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {categoryList.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
              >
                <span className="font-bold text-[#0B1730]">{c.name}</span>
                <Badge variant="neutral">{c.defaultPriority}</Badge>
                {c.departmentName && (
                  <span className="text-[#64748B]">→ {c.departmentName}</span>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={addCategory}
            className="grid gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-4"
          >
            <Input
              placeholder="Category Name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              required
            />
            <Select
              value={catPriority}
              onChange={(e) => setCatPriority(e.target.value)}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
            <Select value={catDeptId} onChange={(e) => setCatDeptId(e.target.value)}>
              <option value="">Default Dept (Optional)</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="accent" disabled={busySection === "category"}>
              <Plus className="h-4 w-4" />
              {busySection === "category" ? "Adding..." : "Add Category"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
