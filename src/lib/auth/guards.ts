import "server-only";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { cachedLookup } from "@/lib/cache";
import { ForbiddenError, UnauthorizedError } from "@/lib/api-response";
import { hasPermission, type PermissionKey } from "./permissions";

export interface AuthenticatedUserContext {
  userId: string;
  email: string;
  name: string;
  platformRole: "SUPER_ADMIN" | "STANDARD";
}

export interface BusinessMemberContext extends AuthenticatedUserContext {
  organizationId: string;
  organizationName: string;
  organizationStatus: string;
  memberId: string;
  roleCode: string;
  branchId: string | null;
  departmentId: string | null;
  permissions: string[];
}

export interface CustomerContext extends AuthenticatedUserContext {
  isCustomer: true;
}

export async function requireAuth(): Promise<AuthenticatedUserContext> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required");
  }

  const dbUser = await cachedLookup(`auth:user:${session.user.id}`, 15_000, () =>
    db.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true, name: true, platformRole: true, isActive: true },
    })
  );

  if (!dbUser || !dbUser.isActive) {
    throw new UnauthorizedError("Account is inactive or unavailable");
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    platformRole: dbUser.platformRole,
  };
}

export async function requireSuperAdmin(): Promise<AuthenticatedUserContext> {
  const user = await requireAuth();
  if (user.platformRole !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Admin privileges required");
  }
  return user;
}

export async function requireBusinessMember(
  organizationIdOverride?: string | null
): Promise<BusinessMemberContext> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required");
  }

  const targetOrgId =
    organizationIdOverride ?? session.user.activeOrganizationId ?? null;

  if (!targetOrgId) {
    throw new ForbiddenError("No active business organization membership");
  }

  const membership = await cachedLookup(
    `auth:member:${session.user.id}:${targetOrgId}`,
    15_000,
    () =>
      db.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: session.user.id,
            organizationId: targetOrgId,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              platformRole: true,
              isActive: true,
            },
          },
          organization: {
            select: { id: true, name: true, status: true },
          },
          role: {
            select: {
              code: true,
              rolePermissions: {
                select: { permission: { select: { key: true } } },
              },
            },
          },
        },
      })
  );

  if (!membership || membership.status !== "ACTIVE") {
    throw new ForbiddenError("Active organization membership required");
  }

  // Support both live DB join (single query) and unit-test mocks without nested `user`
  const memberUser =
    membership.user ??
    (await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        platformRole: true,
        isActive: true,
      },
    }));

  if (!memberUser || !memberUser.isActive) {
    throw new UnauthorizedError("Account is inactive or unavailable");
  }

  if (membership.organization.status === "SUSPENDED") {
    throw new ForbiddenError(
      "This business workspace is currently suspended. Contact platform support."
    );
  }

  const permissions = membership.role.rolePermissions.map(
    (rp) => rp.permission.key
  );

  return {
    userId: memberUser.id,
    email: memberUser.email,
    name: memberUser.name,
    platformRole: memberUser.platformRole,
    organizationId: membership.organizationId,
    organizationName: membership.organization.name,
    organizationStatus: membership.organization.status,
    memberId: membership.id,
    roleCode: membership.role.code,
    branchId: membership.branchId,
    departmentId: membership.departmentId,
    permissions,
  };
}

export async function requirePermission(
  permission: PermissionKey,
  organizationIdOverride?: string | null
): Promise<BusinessMemberContext> {
  const ctx = await requireBusinessMember(organizationIdOverride);
  if (!hasPermission(ctx.permissions, permission)) {
    throw new ForbiddenError(`Missing required permission: ${permission}`);
  }
  return ctx;
}

export async function requireCustomer(): Promise<CustomerContext> {
  const user = await requireAuth();
  if (user.platformRole === "SUPER_ADMIN") {
    throw new ForbiddenError("Customer account required");
  }
  return {
    ...user,
    isCustomer: true,
  };
}

export async function requireComplaintOwnershipForCustomer(complaintId: string) {
  const customer = await requireCustomer();
  const complaint = await db.complaint.findFirst({
    where: {
      id: complaintId,
      customerId: customer.userId,
    },
  });
  if (!complaint) {
    throw new ForbiddenError("Complaint not found or access denied");
  }
  return { customer, complaint };
}

export async function requireComplaintInOrganization(
  complaintId: string,
  requiredPermission: PermissionKey = "complaints.view"
) {
  const member = await requirePermission(requiredPermission);
  const complaint = await db.complaint.findFirst({
    where: {
      id: complaintId,
      organizationId: member.organizationId,
    },
  });
  if (!complaint) {
    throw new ForbiddenError("Complaint not found in your organization");
  }
  return { member, complaint };
}
