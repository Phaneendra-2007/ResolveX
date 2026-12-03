import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockAuth, mockDb } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockDb: {
    user: { findUnique: vi.fn() },
    organization: { findUnique: vi.fn() },
    organizationMember: { findUnique: vi.fn() },
    complaintCategory: { findFirst: vi.fn() },
    branch: { findFirst: vi.fn() },
    slaConfiguration: { findFirst: vi.fn() },
    customerProfile: { upsert: vi.fn() },
    complaint: { count: vi.fn(), findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
    complaintUpdate: { create: vi.fn() },
    notification: { create: vi.fn() },
    feedback: { findUnique: vi.fn(), create: vi.fn() },
    aiPreventionPlan: { findFirst: vi.fn(), update: vi.fn() },
    aiRootCauseReport: { update: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("@/lib/db", () => ({
  db: mockDb,
  isDatabaseConfigured: () => true,
}));

import { POST as submitComplaintRoute } from "@/app/api/customer/complaints/route";
import { POST as submitFeedbackRoute } from "@/app/api/customer/complaints/[id]/feedback/route";
import { POST as approvePlanRoute } from "@/app/api/prevention/plans/[id]/approve/route";

describe("Complaints, Feedback & Prevention Plans (Free-of-Cost Platform)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unconfirmed AI_ASSISTANT complaint submission", async () => {
    mockAuth.mockResolvedValue({ user: { id: "cust-1" } });
    mockDb.user.findUnique.mockResolvedValue({
      id: "cust-1",
      email: "c@test.io",
      name: "Cust",
      platformRole: "STANDARD",
      isActive: true,
    });

    const req = new NextRequest("http://localhost/api/customer/complaints", {
      method: "POST",
      body: JSON.stringify({
        organizationId: "org-1",
        title: "Delayed express order",
        description: "Order arrived 24 hours past the promised window.",
        channel: "AI_ASSISTANT",
        aiConfirmedByCustomer: false,
      }),
    });

    const res = await submitComplaintRoute(req);
    expect(res.status).toBe(403);
  });

  it("allows customer complaint submission without subscription or monthly quota limits", async () => {
    mockAuth.mockResolvedValue({ user: { id: "cust-2" } });
    mockDb.user.findUnique.mockResolvedValue({
      id: "cust-2",
      email: "c2@test.io",
      name: "Cust 2",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.organization.findUnique.mockResolvedValue({
      id: "org-1",
      name: "SwiftCart",
      status: "ACTIVE",
      profile: { publicSubmissionEnabled: true },
    });
    mockDb.slaConfiguration.findFirst.mockResolvedValue(null);
    mockDb.complaint.count.mockResolvedValue(5000);
    mockDb.$transaction.mockImplementation(async (cb) => {
      const tx = {
        customerProfile: { upsert: vi.fn().mockResolvedValue({}) },
        complaint: {
          create: vi.fn().mockResolvedValue({
            id: "comp-new",
            ticketNumber: "RX-6001-ABC",
            channel: "WEB",
          }),
        },
        complaintUpdate: { create: vi.fn().mockResolvedValue({}) },
        notification: { create: vi.fn().mockResolvedValue({}) },
      };
      return cb(tx);
    });

    const req = new NextRequest("http://localhost/api/customer/complaints", {
      method: "POST",
      body: JSON.stringify({
        organizationId: "org-1",
        title: "Parcel damaged during transit",
        description: "Outer carton crushed and item screen cracked.",
      }),
    });

    const res = await submitComplaintRoute(req);
    expect(res.status).toBe(201);
  });

  it("prevents duplicate feedback submission on the same complaint", async () => {
    mockAuth.mockResolvedValue({ user: { id: "cust-1" } });
    mockDb.user.findUnique.mockResolvedValue({
      id: "cust-1",
      email: "c@test.io",
      name: "Cust",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.complaint.findFirst.mockResolvedValue({
      id: "comp-1",
      organizationId: "org-1",
      customerId: "cust-1",
    });
    mockDb.feedback.findUnique.mockResolvedValue({ id: "fb-existing" });

    const req = new NextRequest("http://localhost/api/customer/complaints/comp-1/feedback", {
      method: "POST",
      body: JSON.stringify({
        rating: 5,
        resolutionSatisfied: true,
      }),
    });

    const res = await submitFeedbackRoute(req, {
      params: Promise.resolve({ id: "comp-1" }),
    });
    expect(res.status).toBe(409);
  });

  it("enforces prevention.approve permission and activates approved Prevention Plan", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "u-admin", activeOrganizationId: "org-1" },
    });
    mockDb.user.findUnique.mockResolvedValue({
      id: "u-admin",
      email: "admin@org.io",
      name: "Admin",
      platformRole: "STANDARD",
      isActive: true,
    });
    mockDb.organizationMember.findUnique.mockResolvedValue({
      id: "mem-1",
      userId: "u-admin",
      organizationId: "org-1",
      status: "ACTIVE",
      organization: { id: "org-1", name: "SwiftCart", status: "ACTIVE" },
      role: {
        code: "ORG_OWNER",
        rolePermissions: [{ permission: { key: "prevention.approve" } }],
      },
    });
    mockDb.aiPreventionPlan.findFirst.mockResolvedValue({
      id: "plan-1",
      organizationId: "org-1",
      rootCauseReportId: "rc-1",
      approvalStatus: "PENDING_APPROVAL",
    });
    mockDb.$transaction.mockImplementation(async (cb) => {
      const tx = {
        aiPreventionPlan: {
          update: vi.fn().mockResolvedValue({ id: "plan-1", approvalStatus: "ACTIVE" }),
        },
        aiRootCauseReport: { update: vi.fn().mockResolvedValue({ id: "rc-1" }) },
      };
      return cb(tx);
    });

    const req = new NextRequest("http://localhost/api/prevention/plans/plan-1/approve", {
      method: "POST",
      body: JSON.stringify({ decision: "APPROVED" }),
    });

    const res = await approvePlanRoute(req, {
      params: Promise.resolve({ id: "plan-1" }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.plan.approvalStatus).toBe("ACTIVE");
  });
});
