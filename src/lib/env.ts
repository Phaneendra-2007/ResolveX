import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  AUTH_URL: z.string().url().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_DEFAULT_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_PRO_MODEL: z.string().default("gemini-2.5-pro"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid server environment configuration:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid server environment configuration.");
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function requireEnvKey(key: "DATABASE_URL" | "AUTH_SECRET" | "GEMINI_API_KEY"): string {
  const env = getServerEnv();
  const value = env[key];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required server environment variable: ${key}`);
  }
  return value;
}
