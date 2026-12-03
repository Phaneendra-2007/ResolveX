import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  ALL_PERMISSION_DEFS,
  SYSTEM_ROLE_CODES,
  SYSTEM_ROLE_PERMISSIONS,
} from "@/lib/auth/permissions";
import { recordAuditLog } from "@/lib/audit";
import { ConflictError, created, handleApiError } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";
import { slugify } from "@/lib/utils";

const registerSchema = z.discriminatedUnion("accountType", [
  z.object({
    accountType: z.literal("CUSTOMER"),
    name: z.string().min(2).max(100).trim(),
    email: z.string().email().toLowerCase().trim(),
    password: z.string().min(8).max(128),
    phone: z.string().max(30).optional(),
  }),
  z.object({
    accountType: z.literal("BUSINESS"),
    name: z.string().min(2).max(100).trim(),
    email: z.string().email().toLowerCase().trim(),
    password: z.string().min(8).max(128),
    phone: z.string().max(30).optional(),
    businessName: z.string().min(2).max(120).trim(),
    industry: z.string().min(2).max(80).trim(),
    website: z.string().url().optional().or(z.literal("")),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    assertRateLimit(`register:${ip}`, { windowMs: 60_000, maxRequests: 15 });

    const body = await req.json();
    const input = registerSchema.parse(body);

    const existing = await db.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError("An account with this email already exists.");
    }

    const passwordHash = await hashPassword(input.password);

    if (input.accountType === "CUSTOMER") {
      const user = await db.user.create({
        data: {
          email: input.email,
          passwordHash,
          name: input.name,
          phone: input.phone ?? null,
          platformRole: "STANDARD",
        },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      await recordAuditLog({
        actorUserId: user.id,
        action: "CUSTOMER_REGISTERED",
        resourceType: "User",
        resourceId: user.id,
        ipAddress: ip,
      });

      return created({
        accountType: "CUSTOMER",
        user,
        redirectTo: "/login",
      });
    }

    // BUSINESS REGISTRATION: provision User + Organization + Roles + Default Ops Structure (100% Free)
    const baseSlug = slugify(input.businessName) || "business";
    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const orgSlug = `${baseSlug}-${uniqueSuffix}`;

    // Ensure baseline permissions exist once outside the transaction (single batch query)
    let allPerms = await db.permission.findMany();
    if (allPerms.length < ALL_PERMISSION_DEFS.length) {
      await db.permission.createMany({
        data: ALL_PERMISSION_DEFS,
        skipDuplicates: true,
      });
      allPerms = await db.permission.findMany();
    }
    const permMap = new Map(allPerms.map((p) => [p.key, p.id]));

    const result = await db.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash,
            name: input.name,
            phone: input.phone ?? null,
            platformRole: "STANDARD",
          },
        });

        const organization = await tx.organization.create({
          data: {
            name: input.businessName,
            slug: orgSlug,
            industry: input.industry,
            status: "ACTIVE",
            onboardingCompleted: false,
          },
        });

        const [, hqBranch] = await Promise.all([
          tx.businessProfile.create({
            data: {
              organizationId: organization.id,
              supportEmail: input.email,
              website: input.website ? input.website : null,
            },
          }),
          tx.branch.create({
            data: {
              organizationId: organization.id,
              name: "Headquarters",
              code: "HQ",
              isActive: true,
            },
          }),
        ]);

        const supportDept = await tx.department.create({
          data: {
            organizationId: organization.id,
            branchId: hqBranch.id,
            name: "Customer Support",
            description: "Primary customer resolution team",
          },
        });

        await Promise.all([
          tx.department.createMany({
            data: [
              {
                organizationId: organization.id,
                branchId: hqBranch.id,
                name: "Operations & Fulfillment",
                description: "Delivery, logistics, and service execution",
              },
              {
                organizationId: organization.id,
                branchId: hqBranch.id,
                name: "Billing & Accounts",
                description: "Invoices, refunds, and payment inquiries",
              },
            ],
          }),
          tx.complaintCategory.createMany({
            data: [
              {
                organizationId: organization.id,
                name: "Service Quality",
                defaultPriority: "MEDIUM",
                defaultDepartmentId: supportDept.id,
              },
              {
                organizationId: organization.id,
                name: "Delivery & Fulfillment",
                defaultPriority: "HIGH",
                defaultDepartmentId: supportDept.id,
              },
              {
                organizationId: organization.id,
                name: "Billing & Charges",
                defaultPriority: "HIGH",
                defaultDepartmentId: supportDept.id,
              },
            ],
          }),
          tx.slaConfiguration.createMany({
            data: [
              { organizationId: organization.id, priority: "URGENT", firstResponseMinutes: 30, resolutionMinutes: 240 },
              { organizationId: organization.id, priority: "HIGH", firstResponseMinutes: 60, resolutionMinutes: 720 },
              { organizationId: organization.id, priority: "MEDIUM", firstResponseMinutes: 180, resolutionMinutes: 1440 },
              { organizationId: organization.id, priority: "LOW", firstResponseMinutes: 480, resolutionMinutes: 2880 },
            ],
          }),
          tx.aiAgentConfig.create({
            data: {
              organizationId: organization.id,
              agentType: "BUSINESS_ADMIN",
              autonomyLevel: 1,
              autoClassify: true,
              autoRoute: false,
              autoDraftReply: true,
              dailyRequestLimit: 250,
            },
          }),
        ]);

        // Create organization roles in parallel, then attach permissions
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
            .map((key) => permMap.get(key))
            .filter((id): id is string => Boolean(id))
            .map((permissionId) => ({
              roleId: role.id,
              permissionId,
            }))
        );

        await Promise.all([
          tx.rolePermission.createMany({ data: rolePermissionRows }),
          tx.organizationMember.create({
            data: {
              userId: user.id,
              organizationId: organization.id,
              roleId: ownerRole.id,
              branchId: hqBranch.id,
              departmentId: supportDept.id,
              jobTitle: "Business Owner",
              isOperationalAssignee: true,
              status: "ACTIVE",
            },
          }),
        ]);

        return { user, organization };
      },
      { maxWait: 10_000, timeout: 25_000 }
    );

    await recordAuditLog({
      actorUserId: result.user.id,
      organizationId: result.organization.id,
      action: "BUSINESS_REGISTERED",
      resourceType: "Organization",
      resourceId: result.organization.id,
      ipAddress: ip,
    });

    return created({
      accountType: "BUSINESS",
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
      organization: {
        id: result.organization.id,
        name: result.organization.name,
        slug: result.organization.slug,
      },
      redirectTo: "/login",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
