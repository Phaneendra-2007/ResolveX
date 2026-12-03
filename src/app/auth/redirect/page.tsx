import { redirect } from "next/navigation";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export default async function PostLoginRedirectPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.platformRole === "SUPER_ADMIN") {
    redirect("/super-admin");
  }

  if (session.user.activeOrganizationId) {
    redirect("/business");
  }

  redirect("/customer");
}
