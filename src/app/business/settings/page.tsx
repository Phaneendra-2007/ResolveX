import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BusinessSettingsManager } from "@/components/business/settings-manager";

export const dynamic = "force-dynamic";

export default async function BusinessSettingsPage() {
  const session = await auth();
  const orgId = session?.user?.activeOrganizationId;
  if (!orgId) redirect("/auth/redirect");

  const [slas, categories, departments, aiConfig] = await Promise.all([
    db.slaConfiguration.findMany({
      where: { organizationId: orgId },
      orderBy: { firstResponseMinutes: "asc" },
    }),
    db.complaintCategory.findMany({
      where: { organizationId: orgId },
      include: { defaultDepartment: { select: { name: true } } },
      orderBy: { name: "asc" },
    }),
    db.department.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { name: "asc" },
    }),
    db.aiAgentConfig.findFirst({
      where: { organizationId: orgId, agentType: "BUSINESS_ADMIN" },
    }),
  ]);

  return (
    <BusinessSettingsManager
      initialSlas={slas}
      categories={categories.map((c) => ({
        id: c.id,
        name: c.name,
        defaultPriority: c.defaultPriority,
        departmentName: c.defaultDepartment?.name ?? null,
      }))}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      aiConfig={{
        autonomyLevel: aiConfig?.autonomyLevel ?? 1,
        autoClassify: aiConfig?.autoClassify ?? true,
        autoRoute: aiConfig?.autoRoute ?? false,
        autoDraftReply: aiConfig?.autoDraftReply ?? true,
        customToneInstructions: aiConfig?.customToneInstructions ?? "",
      }}
    />
  );
}
