import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError, ok } from "@/lib/api-response";

const settingsSchema = z.object({
  defaultGeminiModel: z.string().min(3).max(80),
  defaultDailyAiLimit: z.number().int().min(50).max(100000),
  maintenanceMode: z.boolean(),
});

const SETTING_KEY = "platform_global_config";

const DEFAULT_SETTINGS = {
  defaultGeminiModel: "gemini-2.5-flash",
  defaultDailyAiLimit: 1000,
  maintenanceMode: false,
};

export async function GET() {
  try {
    await requireSuperAdmin();
    const record = await db.platformSetting.findUnique({
      where: { key: SETTING_KEY },
    });
    return ok({
      settings: (record?.valueJson as typeof DEFAULT_SETTINGS | undefined) ?? DEFAULT_SETTINGS,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const input = settingsSchema.parse(await req.json());

    const saved = await db.platformSetting.upsert({
      where: { key: SETTING_KEY },
      update: { valueJson: input },
      create: { key: SETTING_KEY, valueJson: input },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "SUPER_ADMIN_SETTINGS_UPDATED",
      resourceType: "PlatformSetting",
      resourceId: SETTING_KEY,
      metadata: input,
    });

    return ok({ settings: saved.valueJson });
  } catch (error) {
    return handleApiError(error);
  }
}
