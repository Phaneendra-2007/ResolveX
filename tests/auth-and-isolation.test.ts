import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockAuth, mockDb } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockDb: {
    user: { findUnique: vi.fn() },
    organizationMember: { findUnique: vi.fn() },
    complaint: { findFirst: vi.fn(), findUnique: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("@/lib/db", () => ({
  db: mockDb,
  isDatabaseConfigured: () => true,
}));

import {
  requireSuperAdmin,
  requireBusinessMember,
  requireComplaintInOrganization,
  requireComplaintOwnershipForCustomer,
} from "@/lib/auth/guards";
import { GET as getSuperAdminOverviewRoute } from "@/app/api/super-admin/overview/route";
import { GET as getCustomerComplaintDetailRoute } from "@/app/api/customer/complaints/[id]/route";

describe("Authentication, RBAC & Multi-Tenant Isolation Guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 on Super Admin API when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const res = await getSuperAdminOverviewRoute();
    expect(res.status).toBe(401);
  });

  it("blocks non-Super-Admin users with 403 Forbidden", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", platformRole: "STANDARD" },
    });
    mockDb.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "user@biz.com",
      name: "Biz",
      platformRole: "STANDARD",
      isActive: true,
    });

    await expect(requireSuperAdmin()).rejects.toMatchObject({
      statusCode: 403,
    });

    const res = await getSuperAdminOverviewRoute();
    expect(res.status).toBe(403);
  });

  it("blocks suspended organizations or inactive memberships", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "u-biz", activeOrganizationId: "org-suspended" },
    });
    mockDb.user.findUnique.mockResolvedValue({
      id: "u-biz",
      email: "admin@suspended.io",
      name: "Admin",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.organizationMember.findUnique.mockResolvedValue({
      id: "mem-1",
      userId: "u-biz",
      organizationId: "org-suspended",
      status: "ACTIVE",
      organization: { id: "org-suspended", name: "Suspended Co", status: "SUSPENDED" },
      role: { code: "ORG_OWNER", rolePermissions: [] },
    });

    await expect(requireBusinessMember()).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it("prevents Business Tenant A from accessing Business Tenant B complaints", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "u-org-a", activeOrganizationId: "org-A" },
    });
    mockDb.user.findUnique.mockResolvedValue({
      id: "u-org-a",
      email: "admin@orga.io",
      name: "Org A Admin",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.organizationMember.findUnique.mockResolvedValue({
      id: "mem-a",
      userId: "u-org-a",
      organizationId: "org-A",
      status: "ACTIVE",
      organization: { id: "org-A", name: "Org A", status: "ACTIVE" },
      role: {
        code: "ORG_OWNER",
        rolePermissions: [{ permission: { key: "complaints.view" } }],
      },
    });
    // Complaint belongs to org-B, so query scoped by organizationId: org-A returns null
    mockDb.complaint.findFirst.mockResolvedValue(null);

    await expect(
      requireComplaintInOrganization("complaint-in-org-B", "complaints.view")
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("enforces strict customer ownership and hides internal staff notes", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "cust-A", platformRole: "STANDARD" },
    });
    mockDb.user.findUnique.mockResolvedValue({
      id: "cust-A",
      email: "a@cust.io",
      name: "Alice",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.complaint.findFirst.mockResolvedValue(null);

    await expect(
      requireComplaintOwnershipForCustomer("complaint-of-cust-B")
    ).rejects.toMatchObject({ statusCode: 403 });

    // Now test authorized customer fetching own complaint: verify isInternalNote: false filter
    mockDb.complaint.findFirst.mockResolvedValue({
      id: "comp-1",
      customerId: "cust-A",
    });
    mockDb.complaint.findUnique.mockResolvedValue({
      id: "comp-1",
      updates: [{ id: "u1", message: "Public update" }],
    });

    const res = await getCustomerComplaintDetailRoute(
      new NextRequest("http://localhost/api/customer/complaints/comp-1"),
      { params: Promise.resolve({ id: "comp-1" }) }
    );
    expect(res.status).toBe(200);
    expect(mockDb.complaint.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          updates: expect.objectContaining({
            where: { isInternalNote: false },
          }),
        }),
      })
    );
  });
});
