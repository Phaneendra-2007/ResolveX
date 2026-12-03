import { db, isDatabaseConfigured } from "@/lib/db";
import { SuperAdminSettingsForm } from "@/components/super-admin/settings-form";

export const dynamic = "force-dynamic";

export default async function SuperAdminSettingsPage() {
  const record = isDatabaseConfigured()
    ? await db.platformSetting.findUnique({
        where: { key: "platform_global_config" },
      })
    : null;

  const raw = record?.valueJson as {
    defaultGeminiModel?: string;
    defaultDailyAiLimit?: number;
    maintenanceMode?: boolean;
  } | null;

  const initialSettings = {
    defaultGeminiModel: raw?.defaultGeminiModel ?? "gemini-2.5-flash",
    defaultDailyAiLimit: raw?.defaultDailyAiLimit ?? 1000,
    maintenanceMode: raw?.maintenanceMode ?? false,
  };

  return <SuperAdminSettingsForm initialSettings={initialSettings} />;
}
