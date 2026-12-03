import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { OnboardingWizard } from "@/components/business/onboarding-wizard";

export const dynamic = "force-dynamic";

export default async function BusinessOnboardingPage() {
  const session = await auth();
  if (!session?.user?.activeOrganizationId) {
    redirect("/auth/redirect");
  }

  return (
    <div className="py-6">
      <OnboardingWizard
        organizationName={session.user.activeOrganizationName ?? "Your Business"}
        initialSupportEmail={session.user.email ?? ""}
      />
    </div>
  );
}
