import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { handleApiError, ok } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.COMPLAINTS_VIEW);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const branchId = searchParams.get("branchId");
    const departmentId = searchParams.get("departmentId");

    const complaints = await db.complaint.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(status ? { status: status as never } : {}),
        ...(priority ? { priority: priority as never } : {}),
        ...(branchId ? { branchId } : {}),
        ...(departmentId ? { departmentId } : {}),
      },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        branch: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
        assignments: {
          where: { isActive: true },
          include: {
            member: {
              include: { user: { select: { name: true, email: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok({ complaints });
  } catch (error) {
    return handleApiError(error);
  }
}
