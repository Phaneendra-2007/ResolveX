import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import {
  ALL_PERMISSION_DEFS,
  SYSTEM_ROLE_CODES,
  SYSTEM_ROLE_PERMISSIONS,
} from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { ConflictError, created, handleApiError, ok } from "@/lib/api-response";
import { slugify } from "@/lib/utils";

const createBusinessSchema = z.object({
  businessName: z.string().min(2).max(120).trim(),
  industry: z.string().min(2).max(80).trim(),
  ownerName: z.string().min(2).max(100).trim(),
  ownerEmail: z.string().email().toLowerCase().trim(),
  ownerPassword: z.string().min(8).max(128),
});

export async function GET() {
  try {
    await requireSuperAdmin();
    const organizations = await db.organization.findMany({
      include: {
        _count: {
          select: {
            branches: true,
            members: true,
            complaints: true,
            customerProfiles: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({ organizations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const input = createBusinessSchema.parse(await req.json());

    const existingUser = await db.user.findUnique({
      where: { email: input.ownerEmail },
    });
    if (existingUser) {
      throw new ConflictError("A user with this owner email already exists.");
    }

    const passwordHash = await hashPassword(input.ownerPassword);
    const slug = `${slugify(input.businessName) || "org"}-${Math.random().toString(36).slice(2, 6)}`;

    let allPerms = await db.permission.findMany();
    if (allPerms.length < ALL_PERMISSION_DEFS.length) {
      await db.permission.createMany({
        data: ALL_PERMISSION_DEFS,
        skipDuplicates: true,
      });
      allPerms = await db.permission.findMany();
    }
    const permMap = new Map(allPerms.map((p) => [p.key, p.id]));

    const org = await db.$transaction(
      async (tx) => {
        const owner = await tx.user.create({
          data: {
            email: input.ownerEmail,
            name: input.ownerName,
            passwordHash,
            platformRole: "STANDARD",
          },
        });

        const organization = await tx.organization.create({
          data: {
            name: input.businessName,
            slug,
            industry: input.industry,
            status: "ACTIVE",
            onboardingCompleted: false,
          },
        });

        const [, branch] = await Promise.all([
          tx.businessProfile.create({
            data: {
              organizationId: organization.id,
              supportEmail: input.ownerEmail,
            },
          }),
          tx.branch.create({
            data: {
              organizationId: organization.id,
              name: "Headquarters",
              code: "HQ",
            },
          }),
        ]);

        const dept = await tx.department.create({
          data: {
            organizationId: organization.id,
            branchId: branch.id,
            name: "Customer Support",
          },
        });

        const createdRoles = await Promise.all(
          Object.values(SYSTEM_ROLE_CODES).map((roleCode) =>
            tx.role.create({
              data: {
                organizationId: organization.id,
                code: roleCode,
                name: roleCode.replace(/_/g, " "),
                isSystem: true,
              },
            })
          )
        );

        const ownerRole = createdRoles.find(
          (r) => r.code === SYSTEM_ROLE_CODES.ORG_OWNER
        );
        if (!ownerRole) {
          throw new Error("Failed to provision organization owner role.");
        }

        const rolePermissionRows = createdRoles.flatMap((role) =>
          (SYSTEM_ROLE_PERMISSIONS[role.code] ?? [])
            .map((k) => permMap.get(k))
            .filter((id): id is string => Boolean(id))
            .map((permissionId) => ({ roleId: role.id, permissionId }))
        );

        await Promise.all([
          tx.rolePermission.createMany({ data: rolePermissionRows }),
          tx.organizationMember.create({
            data: {
              userId: owner.id,
              organizationId: organization.id,
              roleId: ownerRole.id,
              branchId: branch.id,
              departmentId: dept.id,
              jobTitle: "Business Owner",
            },
          }),
        ]);

        return organization;
      },
      { maxWait: 10_000, timeout: 25_000 }
    );

    await recordAuditLog({
      actorUserId: admin.userId,
      organizationId: org.id,
      action: "SUPER_ADMIN_BUSINESS_CREATED",
      resourceType: "Organization",
      resourceId: org.id,
    });

    return created({ organization: org });
  } catch (error) {
    return handleApiError(error);
  }
}
