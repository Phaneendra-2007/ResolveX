import { AppError } from "@/lib/api-response";

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
]);

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "attachment";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  if (!cleaned || cleaned === "." || cleaned === "..") {
    return "attachment";
  }
  return cleaned;
}

export function validateAttachmentUpload(input: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { safeFileName: string; mimeType: string; sizeBytes: number } {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(input.mimeType)) {
    throw new AppError(
      `Unsupported file type: ${input.mimeType}. Allowed: PNG, JPEG, WEBP, PDF, TXT.`,
      400,
      "INVALID_FILE_TYPE"
    );
  }

  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    throw new AppError("File cannot be empty.", 400, "INVALID_FILE_SIZE");
  }

  if (input.sizeBytes > MAX_UPLOAD_SIZE_BYTES) {
    throw new AppError(
      "File exceeds maximum allowed size of 5 MB.",
      400,
      "FILE_TOO_LARGE"
    );
  }

  return {
    safeFileName: sanitizeFileName(input.fileName),
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
  };
}
