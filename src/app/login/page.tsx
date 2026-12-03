import { ResolveXLogo } from "@/components/brand/resolvex-logo";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F8FAFC] via-white to-[#EFF6FF]">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <ResolveXLogo href="/" size="md" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <LoginForm callbackUrl={params.callbackUrl} />
      </main>
    </div>
  );
}
