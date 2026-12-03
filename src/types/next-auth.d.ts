import type { DefaultSession } from "next-auth";
import type { PlatformRole } from "@/types/domain";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      platformRole: PlatformRole;
      activeOrganizationId: string | null;
      activeOrganizationName: string | null;
      activeRoleCode: string | null;
      permissions: string[];
      isCustomer: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    email: string;
    name: string;
    platformRole: PlatformRole;
    activeOrganizationId: string | null;
    activeOrganizationName: string | null;
    activeRoleCode: string | null;
    permissions: string[];
    isCustomer: boolean;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    userId: string;
    platformRole: PlatformRole;
    activeOrganizationId: string | null;
    activeOrganizationName: string | null;
    activeRoleCode: string | null;
    permissions: string[];
    isCustomer: boolean;
  }
}
