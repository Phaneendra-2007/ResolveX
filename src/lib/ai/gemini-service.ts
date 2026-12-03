import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AppError } from "@/lib/api-response";

export interface GeminiGenerateOptions {
  model?: string;
  systemInstruction: string;
  prompt: string;
  temperature?: number;
  responseMimeType?: "text/plain" | "application/json";
  maxRetries?: number;
}

export interface GeminiCallResult {
  text: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /system\s*prompt/gi,
  /you\s+are\s+now\s+/gi,
  /bypass\s+(authorization|security|permissions)/gi,
];

export function sanitizeUntrustedText(input: string, maxLength = 4000): string {
  const clipped = input.slice(0, maxLength).trim();
  return clipped;
}

export function detectPromptInjectionRisk(input: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(input));
}

export class GeminiService {
  private static getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new AppError(
        "GEMINI_API_KEY is not configured in server environment.",
        503,
        "GEMINI_NOT_CONFIGURED"
      );
    }
    return new GoogleGenAI({ apiKey });
  }

  static isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
  }

  static resolveModel(preferred?: string): string {
    if (preferred && preferred.trim().length > 0) return preferred.trim();
    return process.env.GEMINI_DEFAULT_MODEL?.trim() || "gemini-2.5-flash";
  }

  static async generateText(
    options: GeminiGenerateOptions
  ): Promise<GeminiCallResult> {
    const client = this.getClient();
    const model = this.resolveModel(options.model);
    const maxRetries = options.maxRetries ?? 2;

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: options.prompt,
          config: {
            systemInstruction: options.systemInstruction,
            temperature: options.temperature ?? 0.2,
            responseMimeType: options.responseMimeType ?? "text/plain",
          },
        });

        const text = response.text ?? "";
        const usage = response.usageMetadata;

        return {
          text,
          model,
          promptTokens: usage?.promptTokenCount ?? 0,
          completionTokens: usage?.candidatesTokenCount ?? 0,
          totalTokens: usage?.totalTokenCount ?? 0,
        };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes("429") ||
          msg.includes("503") ||
          msg.includes("ECONNRESET") ||
          msg.includes("timeout");

        if (!isTransient || attempt === maxRetries) {
          break;
        }
        const backoffMs = 400 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }

    throw new AppError(
      `Gemini API call failed: ${
        lastError instanceof Error ? lastError.message : "Unknown error"
      }`,
      502,
      "GEMINI_UPSTREAM_ERROR"
    );
  }

  static async generateJson<T>(
    options: Omit<GeminiGenerateOptions, "responseMimeType">,
    schema: z.ZodType<T>
  ): Promise<{ parsed: T; raw: GeminiCallResult }> {
    const raw = await this.generateText({
      ...options,
      responseMimeType: "application/json",
    });

    const cleaned = raw.text
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    let jsonValue: unknown;
    try {
      jsonValue = JSON.parse(cleaned);
    } catch {
      throw new AppError(
        "Gemini returned invalid JSON output.",
        502,
        "GEMINI_INVALID_JSON"
      );
    }

    const validated = schema.safeParse(jsonValue);
    if (!validated.success) {
      throw new AppError(
        "Gemini structured output failed schema validation.",
        502,
        "GEMINI_SCHEMA_MISMATCH",
        validated.error.flatten()
      );
    }

    return { parsed: validated.data, raw };
  }
}
