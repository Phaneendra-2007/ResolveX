import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  ALL_PERMISSION_DEFS,
  SYSTEM_ROLE_CODES,
  SYSTEM_ROLE_PERMISSIONS,
} from "../src/lib/auth/permissions";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding ResolveX PostgreSQL database...");

  // 1. Permissions
  for (const perm of ALL_PERMISSION_DEFS) {
    await prisma.permission.upsert({
      where: { key: perm.key },
      update: { name: perm.name, module: perm.module, description: perm.description },
      create: perm,
    });
  }
  const allPerms = await prisma.permission.findMany();
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  // 2. Super Admin User
  const superAdminHash = await bcrypt.hash("ResolveX#Admin2026!", 12);
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@resolvex.io" },
    update: {},
    create: {
      email: "superadmin@resolvex.io",
      name: "ResolveX Platform Admin",
      passwordHash: superAdminHash,
      platformRole: "SUPER_ADMIN",
    },
  });

  // 4. Demo Organization 1: SwiftCart Logistics
  const bizAdminHash = await bcrypt.hash("Business#2026!", 12);
  const swiftAdmin = await prisma.user.upsert({
    where: { email: "admin@swiftcart.io" },
    update: {},
    create: {
      email: "admin@swiftcart.io",
      name: "Maya Patel",
      passwordHash: bizAdminHash,
      platformRole: "STANDARD",
    },
  });

  const swiftOps = await prisma.user.upsert({
    where: { email: "ops@swiftcart.io" },
    update: {},
    create: {
      email: "ops@swiftcart.io",
      name: "Daniel Brooks",
      passwordHash: bizAdminHash,
      platformRole: "STANDARD",
    },
  });

  const swiftOrg = await prisma.organization.upsert({
    where: { slug: "swiftcart-logistics" },
    update: {},
    create: {
      name: "SwiftCart Logistics",
      slug: "swiftcart-logistics",
      industry: "E-Commerce & Delivery",
      status: "ACTIVE",
      onboardingCompleted: true,
    },
  });

  await prisma.businessProfile.upsert({
    where: { organizationId: swiftOrg.id },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      description: "Same-day urban fulfillment and last-mile parcel delivery.",
      supportEmail: "support@swiftcart.io",
      website: "https://swiftcart.example.com",
      timezone: "America/New_York",
    },
  });

  const northHub = await prisma.branch.upsert({
    where: { organizationId_code: { organizationId: swiftOrg.id, code: "NORTH" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      name: "North Metro Hub",
      code: "NORTH",
      city: "Chicago",
      country: "USA",
    },
  });

  const southHub = await prisma.branch.upsert({
    where: { organizationId_code: { organizationId: swiftOrg.id, code: "SOUTH" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      name: "South Metro Hub",
      code: "SOUTH",
      city: "Austin",
      country: "USA",
    },
  });

  const deliveryDept = await prisma.department.upsert({
    where: { organizationId_name: { organizationId: swiftOrg.id, name: "Delivery Operations" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      branchId: northHub.id,
      name: "Delivery Operations",
      description: "Dispatch, courier routing, and last-mile handoff",
    },
  });

  const supportDept = await prisma.department.upsert({
    where: { organizationId_name: { organizationId: swiftOrg.id, name: "Customer Support" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      branchId: northHub.id,
      name: "Customer Support",
      description: "Frontline complaint intake and customer communication",
    },
  });

  const roleMap = new Map<string, string>();
  for (const roleCode of Object.values(SYSTEM_ROLE_CODES)) {
    const role = await prisma.role.upsert({
      where: { organizationId_code: { organizationId: swiftOrg.id, code: roleCode } },
      update: {},
      create: {
        organizationId: swiftOrg.id,
        code: roleCode,
        name: roleCode.replace(/_/g, " "),
        isSystem: true,
      },
    });
    roleMap.set(roleCode, role.id);

    for (const key of SYSTEM_ROLE_PERMISSIONS[roleCode] ?? []) {
      const permId = permByKey.get(key);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  const swiftAdminMember = await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: swiftAdmin.id, organizationId: swiftOrg.id } },
    update: {},
    create: {
      userId: swiftAdmin.id,
      organizationId: swiftOrg.id,
      roleId: roleMap.get(SYSTEM_ROLE_CODES.ORG_OWNER)!,
      branchId: northHub.id,
      departmentId: supportDept.id,
      jobTitle: "Head of Customer Experience",
    },
  });

  const swiftOpsMember = await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: swiftOps.id, organizationId: swiftOrg.id } },
    update: {},
    create: {
      userId: swiftOps.id,
      organizationId: swiftOrg.id,
      roleId: roleMap.get(SYSTEM_ROLE_CODES.OPS_LEAD)!,
      branchId: northHub.id,
      departmentId: deliveryDept.id,
      jobTitle: "North Hub Dispatch Lead",
    },
  });

  const deliveryCategory = await prisma.complaintCategory.upsert({
    where: { organizationId_name: { organizationId: swiftOrg.id, name: "Delayed Delivery" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      name: "Delayed Delivery",
      defaultPriority: "HIGH",
      defaultDepartmentId: deliveryDept.id,
    },
  });

  const damagedCategory = await prisma.complaintCategory.upsert({
    where: { organizationId_name: { organizationId: swiftOrg.id, name: "Damaged Packaging" } },
    update: {},
    create: {
      organizationId: swiftOrg.id,
      name: "Damaged Packaging",
      defaultPriority: "HIGH",
      defaultDepartmentId: deliveryDept.id,
    },
  });

  const existingSla = await prisma.slaConfiguration.count({
    where: { organizationId: swiftOrg.id },
  });
  if (existingSla === 0) {
    await prisma.slaConfiguration.createMany({
      data: [
        { organizationId: swiftOrg.id, priority: "URGENT", firstResponseMinutes: 30, resolutionMinutes: 240 },
        { organizationId: swiftOrg.id, priority: "HIGH", firstResponseMinutes: 60, resolutionMinutes: 720 },
        { organizationId: swiftOrg.id, priority: "MEDIUM", firstResponseMinutes: 180, resolutionMinutes: 1440 },
        { organizationId: swiftOrg.id, priority: "LOW", firstResponseMinutes: 480, resolutionMinutes: 2880 },
      ],
    });
  }

  const now = new Date();

  // 5. Demo Customers & Complaints (Recurring Delayed Delivery pattern)
  const customerHash = await bcrypt.hash("Customer#2026!", 12);
  const alice = await prisma.user.upsert({
    where: { email: "alice@customer.io" },
    update: {},
    create: {
      email: "alice@customer.io",
      name: "Alice Nguyen",
      passwordHash: customerHash,
      platformRole: "STANDARD",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@customer.io" },
    update: {},
    create: {
      email: "bob@customer.io",
      name: "Bob Martinez",
      passwordHash: customerHash,
      platformRole: "STANDARD",
    },
  });

  await prisma.customerProfile.upsert({
    where: { userId_organizationId: { userId: alice.id, organizationId: swiftOrg.id } },
    update: {},
    create: { userId: alice.id, organizationId: swiftOrg.id, segment: "Prime Member" },
  });
  await prisma.customerProfile.upsert({
    where: { userId_organizationId: { userId: bob.id, organizationId: swiftOrg.id } },
    update: {},
    create: { userId: bob.id, organizationId: swiftOrg.id, segment: "Standard" },
  });

  const sampleComplaints = [
    {
      ticketNumber: "RX-1001",
      customerId: alice.id,
      branchId: northHub.id,
      departmentId: deliveryDept.id,
      categoryId: deliveryCategory.id,
      title: "Same-day parcel arrived 26 hours late without scan update",
      description:
        "Order #SC-9921 was guaranteed by 7 PM yesterday from North Metro Hub, but tracking stalled at 'Out for Delivery' until this evening.",
      status: "IN_PROGRESS" as const,
      priority: "HIGH" as const,
      sourceProductOrService: "Same-Day Express",
      aiSummary: "Same-day express order delayed 26h after stalling on North Hub dispatch scan.",
      aiSentiment: "FRUSTRATED" as const,
      aiUrgencyScore: 82,
    },
    {
      ticketNumber: "RX-1002",
      customerId: bob.id,
      branchId: northHub.id,
      departmentId: deliveryDept.id,
      categoryId: deliveryCategory.id,
      title: "Evening delivery missed window two days in a row",
      description:
        "Courier skipped the 6-9 PM slot twice at North Metro zone and marked recipient unavailable even though I was home.",
      status: "ESCALATED" as const,
      priority: "URGENT" as const,
      sourceProductOrService: "Same-Day Express",
      aiSummary: "Repeated evening delivery miss at North Hub with disputed unavailability status.",
      aiSentiment: "ANGRY" as const,
      aiUrgencyScore: 91,
    },
    {
      ticketNumber: "RX-1003",
      customerId: alice.id,
      branchId: northHub.id,
      departmentId: deliveryDept.id,
      categoryId: deliveryCategory.id,
      title: "Grocery cold-chain package delayed past safe window",
      description:
        "Perishable parcel left North Metro Hub at 1 PM and arrived at 10 PM with melted ice packs.",
      status: "RESOLVED" as const,
      priority: "HIGH" as const,
      sourceProductOrService: "Cold-Chain Express",
      aiSummary: "Cold-chain order delayed 9 hours in transit from North Hub causing spoilage.",
      aiSentiment: "FRUSTRATED" as const,
      aiUrgencyScore: 87,
    },
    {
      ticketNumber: "RX-1004",
      customerId: bob.id,
      branchId: southHub.id,
      departmentId: deliveryDept.id,
      categoryId: damagedCategory.id,
      title: "Outer shipping carton crushed on corner",
      description:
        "Box arrived dented on arrival from South Metro Hub; inner item worked fine but gift box was damaged.",
      status: "RESOLVED" as const,
      priority: "MEDIUM" as const,
      sourceProductOrService: "Standard Ground",
      aiSummary: "External gift box damaged during South Hub standard transit; item intact.",
      aiSentiment: "NEUTRAL" as const,
      aiUrgencyScore: 48,
    },
  ];

  for (const item of sampleComplaints) {
    const createdComplaint = await prisma.complaint.upsert({
      where: {
        organizationId_ticketNumber: {
          organizationId: swiftOrg.id,
          ticketNumber: item.ticketNumber,
        },
      },
      update: {},
      create: {
        organizationId: swiftOrg.id,
        customerId: item.customerId,
        branchId: item.branchId,
        departmentId: item.departmentId,
        categoryId: item.categoryId,
        ticketNumber: item.ticketNumber,
        title: item.title,
        description: item.description,
        status: item.status,
        priority: item.priority,
        sourceProductOrService: item.sourceProductOrService,
        slaResponseDueAt: new Date(now.getTime() + 60 * 60 * 1000),
        slaResolutionDueAt: new Date(now.getTime() + 12 * 60 * 60 * 1000),
        resolvedAt: item.status === "RESOLVED" ? now : null,
        aiSummary: item.aiSummary,
        aiSentiment: item.aiSentiment,
        aiUrgencyScore: item.aiUrgencyScore,
      },
    });

    if (item.ticketNumber === "RX-1001") {
      const existingAssign = await prisma.complaintAssignment.count({
        where: { complaintId: createdComplaint.id },
      });
      if (existingAssign === 0) {
        await prisma.complaintAssignment.create({
          data: {
            complaintId: createdComplaint.id,
            memberId: swiftOpsMember.id,
            assignedByUserId: swiftAdminMember.id,
            reason: "North Hub dispatch delay investigation",
          },
        });
        await prisma.complaintUpdate.create({
          data: {
            complaintId: createdComplaint.id,
            authorUserId: swiftOps.id,
            message:
              "We have located your parcel in the North Metro evening manifest and prioritized it for morning handoff.",
            isInternalNote: false,
            previousStatus: "SUBMITTED",
            newStatus: "IN_PROGRESS",
          },
        });
      }
    }

    if (item.ticketNumber === "RX-1003") {
      await prisma.feedback.upsert({
        where: { complaintId: createdComplaint.id },
        update: {},
        create: {
          complaintId: createdComplaint.id,
          organizationId: swiftOrg.id,
          customerId: alice.id,
          rating: 4,
          npsScore: 8,
          resolutionSatisfied: true,
          comment: "Support resolved the replacement quickly, though delivery delays need fixing.",
          aiSentimentTag: "POSITIVE",
        },
      });
    }
  }

  // 6. Prevention Intelligence Seed (Facts vs. Hypotheses)
  const existingReport = await prisma.aiRootCauseReport.findFirst({
    where: {
      organizationId: swiftOrg.id,
      patternClusterKey: "north-hub-evening-delivery-delay",
    },
  });

  if (!existingReport) {
    const report = await prisma.aiRootCauseReport.create({
      data: {
        organizationId: swiftOrg.id,
        branchId: northHub.id,
        departmentId: deliveryDept.id,
        categoryId: deliveryCategory.id,
        title: "Recurring Evening Dispatch Delays at North Metro Hub",
        patternClusterKey: "north-hub-evening-delivery-delay",
        productOrService: "Same-Day Express",
        affectedComplaintCount: 3,
        timeWindowStart: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
        timeWindowEnd: now,
        verifiedFactsJson: [
          "3 of 4 complaints at SwiftCart Logistics cite delayed arrival from North Metro Hub.",
          "100% of affected tickets involve afternoon/evening express dispatch windows.",
          "North Metro Hub accounts for 75% of current HIGH/URGENT complaints.",
        ],
        aiHypothesesJson: [
          "Evening shift courier handoff capacity at North Metro Hub may be saturated between 17:00 and 20:00.",
          "Automated 'recipient unavailable' status may be triggered when route cutoffs expire.",
        ],
        confidenceScore: 0.86,
        riskLevel: "HIGH",
        status: "UNDER_REVIEW",
      },
    });

    const plan = await prisma.aiPreventionPlan.create({
      data: {
        organizationId: swiftOrg.id,
        rootCauseReportId: report.id,
        title: "North Hub Evening Dispatch Buffer & Route Rebalancing Plan",
        objective: "Eliminate evening express misses and reduce Delayed Delivery complaints by 45% within 30 days.",
        evidenceSummary: "Clustered from North Metro Hub Delayed Delivery tickets (RX-1001, RX-1002, RX-1003).",
        expectedImpact: "40-50% reduction in North Hub SLA breaches and express delay tickets.",
        baselineComplaintRate: 3.0,
        approvalStatus: "PENDING_APPROVAL",
      },
    });

    await prisma.aiPreventionTask.createMany({
      data: [
        {
          preventionPlanId: plan.id,
          assigneeMemberId: swiftOpsMember.id,
          branchId: northHub.id,
          departmentId: deliveryDept.id,
          title: "Audit 17:00-20:00 courier route density at North Metro Hub",
          description: "Compare manifest volume against active evening drivers over the last 14 days.",
          priority: "HIGH",
          status: "TODO",
          createdByAi: true,
        },
        {
          preventionPlanId: plan.id,
          assigneeMemberId: swiftAdminMember.id,
          branchId: northHub.id,
          departmentId: supportDept.id,
          title: "Require photo proof before 'Recipient Unavailable' closure",
          description: "Prevent premature route skips from mislabeling delayed deliveries.",
          priority: "MEDIUM",
          status: "TODO",
          createdByAi: true,
        },
      ],
    });
  }

  // 7. Second Organization for Super Admin comparison: Horizon Care Clinics
  const horizonOrg = await prisma.organization.upsert({
    where: { slug: "horizon-care" },
    update: {},
    create: {
      name: "Horizon Care Clinics",
      slug: "horizon-care",
      industry: "Healthcare Services",
      status: "ACTIVE",
      onboardingCompleted: true,
    },
  });

  await prisma.businessProfile.upsert({
    where: { organizationId: horizonOrg.id },
    update: {},
    create: {
      organizationId: horizonOrg.id,
      description: "Multi-location outpatient diagnostics and patient care centers.",
      supportEmail: "patientcare@horizoncare.example.com",
    },
  });

  // 8. Global AI Agent Defaults + Sample Usage
  for (const agentType of ["SUPER_ADMIN", "BUSINESS_ADMIN", "CUSTOMER"] as const) {
    const existingCfg = await prisma.aiAgentConfig.findFirst({
      where: { organizationId: null, agentType },
    });
    if (!existingCfg) {
      await prisma.aiAgentConfig.create({
        data: {
          organizationId: null,
          agentType,
          modelName: "gemini-2.5-flash",
          autonomyLevel: 1,
          autoClassify: true,
          autoRoute: false,
          autoDraftReply: true,
          dailyRequestLimit: 1000,
        },
      });
    }
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: superAdmin.id,
      action: "DATABASE_SEEDED",
      resourceType: "Platform",
      metadataJson: { seededAt: now.toISOString() },
    },
  });

  console.log("ResolveX database seeded successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
