import { db, isDatabaseConfigured } from "@/lib/db";
import { BusinessesManager } from "@/components/super-admin/businesses-manager";

export const dynamic = "force-dynamic";

export default async function SuperAdminBusinessesPage() {
  const orgs = isDatabaseConfigured()
    ? await db.organization.findMany({
        include: {
          _count: {
            select: { branches: true, members: true, complaints: true },
          },
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const rows = orgs.map((o) => ({
    id: o.id,
    name: o.name,
    slug: o.slug,
    industry: o.industry,
    status: o.status,
    branchesCount: o._count.branches,
    membersCount: o._count.members,
    complaintsCount: o._count.complaints,
  }));

  return <BusinessesManager initialBusinesses={rows} />;
}
