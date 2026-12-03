import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  let databaseStatus: "connected" | "unconfigured" | "unreachable" = "unconfigured";

  if (isDatabaseConfigured()) {
    try {
      await db.$queryRaw`SELECT 1`;
      databaseStatus = "connected";
    } catch {
      databaseStatus = "unreachable";
    }
  }

  return NextResponse.json({
    status: databaseStatus === "unreachable" ? "degraded" : "ok",
    service: "resolvex-api",
    database: databaseStatus,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
}
