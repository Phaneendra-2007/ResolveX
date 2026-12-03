import type { NextAuthConfig } from "next-auth";
import type { PlatformRole } from "@/types/domain";

export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.platformRole = user.platformRole;
        token.activeOrganizationId = user.activeOrganizationId;
        token.activeOrganizationName = user.activeOrganizationName;
        token.activeRoleCode = user.activeRoleCode;
        token.permissions = user.permissions;
        token.isCustomer = user.isCustomer;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId as string;
        session.user.platformRole = (token.platformRole as PlatformRole) ?? "STANDARD";
        session.user.activeOrganizationId =
          (token.activeOrganizationId as string | null) ?? null;
        session.user.activeOrganizationName =
          (token.activeOrganizationName as string | null) ?? null;
        session.user.activeRoleCode =
          (token.activeRoleCode as string | null) ?? null;
        session.user.permissions = (token.permissions as string[]) ?? [];
        session.user.isCustomer = Boolean(token.isCustomer);
      }
      return session;
    },
  },
};
