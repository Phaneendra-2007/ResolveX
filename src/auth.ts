import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { db } from "./lib/db";
import { verifyPassword } from "./lib/auth/password";
import { recordAuditLog } from "./lib/audit";

const loginSchema = z.object({
  identifier: z.string().min(2).max(120).trim().optional(),
  email: z.string().min(2).max(120).trim().optional(),
  password: z.string().min(6),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        identifier: { label: "Email or Name", type: "text" },
        email: { label: "Email or Name", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const rawId = (parsed.data.identifier || parsed.data.email || "").trim();
        if (!rawId) {
          return null;
        }

        const password = parsed.data.password;
        const normalizedEmail = rawId.toLowerCase();

        const candidates = await db.user.findMany({
          where: rawId.includes("@")
            ? { email: normalizedEmail, isActive: true }
            : {
                isActive: true,
                OR: [
                  { email: normalizedEmail },
                  { name: { equals: rawId, mode: "insensitive" } },
                ],
              },
          take: 5,
          include: {
            memberships: {
              where: { status: "ACTIVE" },
              include: {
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
              orderBy: { createdAt: "asc" },
            },
          },
        });

        let matchedUser: (typeof candidates)[number] | null = null;
        for (const candidate of candidates) {
          const valid = await verifyPassword(password, candidate.passwordHash);
          if (valid) {
            matchedUser = candidate;
            break;
          }
        }

        if (!matchedUser) {
          return null;
        }

        const primaryMembership = matchedUser.memberships.find(
          (m) => m.organization.status !== "SUSPENDED"
        );

        const permissions = primaryMembership
          ? primaryMembership.role.rolePermissions.map((rp) => rp.permission.key)
          : [];

        // Non-blocking login timestamp & audit log so sign-in responds fast
        void db.user
          .update({
            where: { id: matchedUser.id },
            data: { lastLoginAt: new Date() },
          })
          .catch(() => {});

        void recordAuditLog({
          actorUserId: matchedUser.id,
          organizationId: primaryMembership?.organizationId ?? null,
          action: "AUTH_LOGIN_SUCCESS",
          resourceType: "User",
          resourceId: matchedUser.id,
        });

        return {
          id: matchedUser.id,
          email: matchedUser.email,
          name: matchedUser.name,
          platformRole: matchedUser.platformRole,
          activeOrganizationId: primaryMembership?.organizationId ?? null,
          activeOrganizationName: primaryMembership?.organization.name ?? null,
          activeRoleCode: primaryMembership?.role.code ?? null,
          permissions,
          isCustomer:
            matchedUser.platformRole !== "SUPER_ADMIN" && !primaryMembership,
        };
      },
    }),
  ],
});
