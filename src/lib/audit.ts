import "server-only";
import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

export interface AuditInput {
  actorUserId?: string | null;
  organizationId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  metadata?: Prisma.InputJsonValue;
}

async function persistAuditLog(input: AuditInput): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        organizationId: input.organizationId ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        ipAddress: input.ipAddress ?? null,
        metadataJson: input.metadata ?? undefined,
      },
    });
  } catch (err) {
    console.error("Failed to persist audit log:", err);
  }
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    after(() => persistAuditLog(input));
  } catch {
    // Outside Next.js request scope (e.g., seed scripts or unit tests)
    await persistAuditLog(input);
  }
}
