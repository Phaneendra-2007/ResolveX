import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  const isSuperAdminRoute = pathname.startsWith("/super-admin");
  const isBusinessRoute = pathname.startsWith("/business");
  const isCustomerRoute = pathname.startsWith("/customer");

  if (!isSuperAdminRoute && !isBusinessRoute && !isCustomerRoute) {
    return NextResponse.next();
  }

  if (!session?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isSuperAdminRoute && session.user.platformRole !== "SUPER_ADMIN") {
    return NextResponse.redirect(
      new URL(session.user.activeOrganizationId ? "/business" : "/customer", req.url)
    );
  }

  if (
    isBusinessRoute &&
    !session.user.activeOrganizationId &&
    session.user.platformRole !== "SUPER_ADMIN"
  ) {
    return NextResponse.redirect(new URL("/customer", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/super-admin/:path*", "/business/:path*", "/customer/:path*"],
};
