import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { hashPassword } from "@/lib/auth/password";
import { recordAuditLog } from "@/lib/audit";
import {
  ConflictError,
  created,
  handleApiError,
  NotFoundError,
  ok,
} from "@/lib/api-response";

const createMemberSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(8).max(128),
  roleCode: z.enum(["ORG_ADMIN", "OPS_LEAD", "OPS_STAFF"]),
  branchId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  jobTitle: z.string().max(100).optional(),
});

const patchMemberSchema = z.object({
  memberId: z.string().min(1),
  roleCode: z.enum(["ORG_OWNER", "ORG_ADMIN", "OPS_LEAD", "OPS_STAFF"]).optional(),
  branchId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
});

export async function GET() {
  try {
    const ctx = await requirePermission(PERMISSIONS.ORG_VIEW);
    const members = await db.organizationMember.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        role: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return ok({ members });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const input = createMemberSchema.parse(await req.json());

    const [role, existingUser] = await Promise.all([
      db.role.findUnique({
        where: {
          organizationId_code: {
            organizationId: ctx.organizationId,
            code: input.roleCode,
          },
        },
      }),
      db.user.findUnique({ where: { email: input.email } }),
    ]);

    if (!role) throw new NotFoundError("Role not found for organization");
    if (existingUser) {
      const alreadyMember = await db.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: existingUser.id,
            organizationId: ctx.organizationId,
          },
        },
      });
      if (alreadyMember) {
        throw new ConflictError("User is already a member of this organization.");
      }
    }

    const passwordHash = existingUser ? null : await hashPassword(input.password);

    const member = await db.$transaction(async (tx) => {
      const user =
        existingUser ??
        (await tx.user.create({
          data: {
            email: input.email,
            name: input.name,
            passwordHash: passwordHash!,
            platformRole: "STANDARD",
          },
        }));

      return tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: ctx.organizationId,
          roleId: role.id,
          branchId: input.branchId || null,
          departmentId: input.departmentId || null,
          jobTitle: input.jobTitle || null,
          status: "ACTIVE",
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          role: { select: { id: true, code: true, name: true } },
          branch: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
      });
    });

    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "TEAM_MEMBER_ADDED",
      resourceType: "OrganizationMember",
      resourceId: member.id,
      metadata: { roleCode: input.roleCode },
    });

    return created({ member });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requirePermission(PERMISSIONS.TEAM_MANAGE);
    const input = patchMemberSchema.parse(await req.json());

    const existing = await db.organizationMember.findFirst({
      where: { id: input.memberId, organizationId: ctx.organizationId },
    });
    if (!existing) throw new NotFoundError("Team member not found");

    let nextRoleId = existing.roleId;
    if (input.roleCode) {
      const role = await db.role.findUnique({
        where: {
          organizationId_code: {
            organizationId: ctx.organizationId,
            code: input.roleCode,
          },
        },
      });
      if (!role) throw new NotFoundError("Target role not found");
      nextRoleId = role.id;
    }

    const member = await db.organizationMember.update({
      where: { id: existing.id },
      data: {
        roleId: nextRoleId,
        branchId: input.branchId !== undefined ? input.branchId : existing.branchId,
        departmentId:
          input.departmentId !== undefined
            ? input.departmentId
            : existing.departmentId,
        status: input.status ?? existing.status,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        role: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
      },
    });

    await recordAuditLog({
      actorUserId: ctx.userId,
      organizationId: ctx.organizationId,
      action: "TEAM_MEMBER_UPDATED",
      resourceType: "OrganizationMember",
      resourceId: member.id,
      metadata: input,
    });

    return ok({ member });
  } catch (error) {
    return handleApiError(error);
  }
}
