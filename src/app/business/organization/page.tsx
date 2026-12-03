import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getBusinessOrganizationSnapshot } from "@/modules/business/service";
import { OrganizationManager } from "@/components/business/organization-manager";

export const dynamic = "force-dynamic";

export default async function BusinessOrganizationPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const data = await getBusinessOrganizationSnapshot(orgId);

  return (
    <OrganizationManager
      organization={{
        id: data.organization.id,
        name: data.organization.name,
        industry: data.organization.industry,
        slug: data.organization.slug,
      }}
      profile={
        data.profile
          ? {
              description: data.profile.description,
              supportEmail: data.profile.supportEmail,
              website: data.profile.website,
              timezone: data.profile.timezone,
            }
          : null
      }
      branches={data.branches.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        city: b.city,
        isActive: b.isActive,
      }))}
      departments={data.departments.map((d) => ({
        id: d.id,
        name: d.name,
        branchName: d.branch?.name ?? null,
        isActive: d.isActive,
      }))}
      members={data.members.map((m) => ({
        id: m.id,
        name: m.user.name,
        email: m.user.email,
        roleCode: m.role.code,
        branchName: m.branch?.name ?? null,
        departmentName: m.department?.name ?? null,
        status: m.status,
      }))}
    />
  );
}
