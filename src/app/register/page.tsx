import { ResolveXLogo } from "@/components/brand/resolvex-logo";
import { RegisterForm } from "@/components/auth/register-form";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F8FAFC] via-white to-[#FFF7ED]/50">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <ResolveXLogo href="/" size="md" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <RegisterForm initialType={params.type} />
      </main>
    </div>
  );
}
