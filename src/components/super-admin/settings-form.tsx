"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SettingsValue {
  defaultGeminiModel: string;
  defaultDailyAiLimit: number;
  maintenanceMode: boolean;
}

export function SuperAdminSettingsForm({
  initialSettings,
}: {
  initialSettings: SettingsValue;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/super-admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setMessage("Platform configuration saved to PostgreSQL.");
      } else {
        setMessage("Failed to save configuration.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Platform Configuration
        </h1>
        <p className="text-sm text-[#475569]">
          Global defaults for Gemini model routing and AI request rate safeguards.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Global Defaults</CardTitle>
          <CardDescription>Stored in PlatformSetting and audited on every update</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Default Gemini Model</Label>
              <Select
                value={settings.defaultGeminiModel}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, defaultGeminiModel: e.target.value }))
                }
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash (Fast & Cost-Efficient)</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro (Deep Reasoning)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Default Daily AI Request Limit</Label>
              <Input
                type="number"
                min={50}
                max={100000}
                value={settings.defaultDailyAiLimit}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    defaultDailyAiLimit: Number(e.target.value),
                  }))
                }
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#0B1730]">
              <input
                type="checkbox"
                checked={settings.maintenanceMode}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, maintenanceMode: e.target.checked }))
                }
                className="h-4 w-4 rounded border-[#CBD5E1]"
              />
              Enable Platform Maintenance Banner
            </label>

            {message && (
              <p className="text-xs font-semibold text-[#2563EB]">{message}</p>
            )}

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Configuration"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
