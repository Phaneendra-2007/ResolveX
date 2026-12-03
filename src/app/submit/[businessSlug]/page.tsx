import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db, isDatabaseConfigured } from "@/lib/db";
import { ResolveXLogo } from "@/components/brand/resolvex-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function BusinessDirectSubmitPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const session = await auth();

  if (session?.user?.id && session.user.platformRole !== "SUPER_ADMIN") {
    redirect(`/customer/new?business=${encodeURIComponent(businessSlug)}`);
  }

  const org = isDatabaseConfigured()
    ? await db.organization.findUnique({
        where: { slug: businessSlug },
        select: { name: true, industry: true, status: true },
      })
    : null;

  if (isDatabaseConfigured() && (!org || org.status === "SUSPENDED")) {
    notFound();
  }

  const businessName = org?.name ?? businessSlug;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <ResolveXLogo href="/" />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl font-extrabold">
              Submit Feedback to {businessName}
            </CardTitle>
            <CardDescription>
              Sign in or create a free customer account to track your complaint updates
              securely.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(`/customer/new?business=${businessSlug}`)}`}
              className="block"
            >
              <Button className="w-full">Sign in to Continue</Button>
            </Link>
            <Link href="/register?type=CUSTOMER" className="block">
              <Button variant="accent" className="w-full">
                Create Customer Account
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
