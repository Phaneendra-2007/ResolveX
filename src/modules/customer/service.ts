import "server-only";
import { db, isDatabaseConfigured } from "@/lib/db";
import { cachedLookup } from "@/lib/cache";
import { ForbiddenError, NotFoundError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

export async function getAvailableBusinessesForCustomer() {
  if (!isDatabaseConfigured()) return [];

  return cachedLookup("public:available-businesses", 15_000, () =>
    db.organization.findMany({
      where: {
        status: "ACTIVE",
        OR: [
          { profile: { is: { publicSubmissionEnabled: true } } },
          { profile: null },
        ],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        industry: true,
        branches: {
          where: { isActive: true },
          select: { id: true, name: true, city: true },
          orderBy: { name: "asc" },
        },
        complaintCategories: {
          where: { isActive: true },
          select: { id: true, name: true, defaultPriority: true },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    })
  );
}

export async function getCustomerDashboardData(customerId: string) {
  if (!isDatabaseConfigured()) {
    return {
      complaints: [],
      unreadNotifications: 0,
      stats: { total: 0, active: 0, resolved: 0 },
    };
  }

  const [complaints, unreadNotifications] = await Promise.all([
    db.complaint.findMany({
      where: { customerId },
      include: {
        organization: { select: { name: true, slug: true } },
        branch: { select: { name: true } },
        category: { select: { name: true } },
        feedback: { select: { id: true, rating: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.notification.count({
      where: { userId: customerId, isRead: false },
    }),
  ]);

  const resolvedSet = new Set(["RESOLVED", "CLOSED"]);
  const resolved = complaints.filter((c) => resolvedSet.has(c.status)).length;

  return {
    complaints,
    unreadNotifications,
    stats: {
      total: complaints.length,
      active: complaints.length - resolved,
      resolved,
    },
  };
}

export interface CreateComplaintInput {
  customerId: string;
  organizationId: string;
  branchId?: string | null;
  categoryId?: string | null;
  title: string;
  description: string;
  sourceProductOrService?: string | null;
  channel?: "WEB" | "MOBILE_WEB" | "AI_ASSISTANT";
  aiConfirmedByCustomer?: boolean;
  aiSummary?: string | null;
  aiSentiment?: "POSITIVE" | "NEUTRAL" | "FRUSTRATED" | "ANGRY" | null;
  aiUrgencyScore?: number | null;
}

export async function createCustomerComplaint(input: CreateComplaintInput) {
  if (input.channel === "AI_ASSISTANT" && input.aiConfirmedByCustomer === false) {
    throw new ForbiddenError(
      "Customer confirmation is required before submitting an AI-assisted complaint."
    );
  }

  const org = await db.organization.findUnique({
    where: { id: input.organizationId },
    include: {
      profile: {
        select: { publicSubmissionEnabled: true },
      },
      branches: input.branchId
        ? {
            where: { id: input.branchId, isActive: true },
            select: { id: true },
            take: 1,
          }
        : false,
      complaintCategories: input.categoryId
        ? {
            where: { id: input.categoryId },
            select: { defaultPriority: true, defaultDepartmentId: true },
            take: 1,
          }
        : false,
      slaConfigurations: {
        where: { isActive: true },
        select: {
          priority: true,
          firstResponseMinutes: true,
          resolutionMinutes: true,
        },
      },
      _count: { select: { complaints: true } },
    },
  });

  if (!org || org.status === "SUSPENDED") {
    throw new NotFoundError("Selected business is unavailable.");
  }

  if (org.profile && !org.profile.publicSubmissionEnabled) {
    throw new ForbiddenError(
      "This business has disabled new public complaint submissions."
    );
  }

  if (input.branchId) {
    const matchedBranch = Array.isArray(org.branches)
      ? org.branches[0]
      : await db.branch.findFirst({
          where: { id: input.branchId, organizationId: org.id, isActive: true },
          select: { id: true },
        });
    if (!matchedBranch) {
      throw new NotFoundError("Selected branch does not belong to this business.");
    }
  }

  let priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT" = "MEDIUM";
  let departmentId: string | null = null;

  if (input.categoryId) {
    const matchedCat = Array.isArray(org.complaintCategories)
      ? org.complaintCategories[0]
      : await db.complaintCategory.findFirst({
          where: { id: input.categoryId, organizationId: org.id },
          select: { defaultPriority: true, defaultDepartmentId: true },
        });
    if (matchedCat) {
      priority = matchedCat.defaultPriority;
      departmentId = matchedCat.defaultDepartmentId;
    }
  }

  const sla = Array.isArray(org.slaConfigurations)
    ? org.slaConfigurations.find((s) => s.priority === priority)
    : await db.slaConfiguration.findFirst({
        where: { organizationId: org.id, priority, isActive: true },
      });

  const now = new Date();
  const slaResponseDueAt = new Date(
    now.getTime() + (sla?.firstResponseMinutes ?? 180) * 60_000
  );
  const slaResolutionDueAt = new Date(
    now.getTime() + (sla?.resolutionMinutes ?? 1440) * 60_000
  );

  const complaintCount =
    typeof org._count?.complaints === "number"
      ? org._count.complaints
      : await db.complaint.count({ where: { organizationId: org.id } });
  const ticketNumber = `RX-${1001 + complaintCount}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const complaint = await db.$transaction(
    async (tx) => {
      const [, created] = await Promise.all([
        tx.customerProfile.upsert({
          where: {
            userId_organizationId: {
              userId: input.customerId,
              organizationId: org.id,
            },
          },
          update: {},
          create: {
            userId: input.customerId,
            organizationId: org.id,
          },
        }),
        tx.complaint.create({
          data: {
            organizationId: org.id,
            customerId: input.customerId,
            branchId: input.branchId ?? null,
            departmentId,
            categoryId: input.categoryId ?? null,
            ticketNumber,
            title: input.title,
            description: input.description,
            channel: input.channel ?? "WEB",
            status: "SUBMITTED",
            priority,
            sourceProductOrService: input.sourceProductOrService ?? null,
            slaResponseDueAt,
            slaResolutionDueAt,
            aiSummary: input.aiSummary ?? null,
            aiSentiment: input.aiSentiment ?? null,
            aiUrgencyScore: input.aiUrgencyScore ?? null,
            aiConfirmedByCustomer: input.aiConfirmedByCustomer ?? true,
            updates: {
              create: {
                authorUserId: input.customerId,
                message: "Complaint submitted by customer.",
                isInternalNote: false,
                newStatus: "SUBMITTED",
              },
            },
          },
          include: {
            organization: { select: { name: true } },
            branch: { select: { name: true } },
            category: { select: { name: true } },
          },
        }),
      ]);

      await tx.notification.create({
        data: {
          userId: input.customerId,
          organizationId: org.id,
          title: `Complaint ${created.ticketNumber} Received`,
          message: `Your complaint to ${org.name} has been logged and queued for triage.`,
          type: "COMPLAINT_SUBMITTED",
          linkUrl: `/customer/complaints/${created.id}`,
        },
      });

      return created;
    },
    { maxWait: 15_000, timeout: 30_000 }
  );

  await recordAuditLog({
    actorUserId: input.customerId,
    organizationId: org.id,
    action: "CUSTOMER_COMPLAINT_SUBMITTED",
    resourceType: "Complaint",
    resourceId: complaint.id,
    metadata: { ticketNumber: complaint.ticketNumber, channel: complaint.channel },
  });

  return complaint;
}
