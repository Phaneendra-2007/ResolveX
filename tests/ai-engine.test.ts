import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb } = vi.hoisted(() => ({
  mockDb: {
    aiExecutionLog: { findUnique: vi.fn(), upsert: vi.fn() },
    aiActionApproval: { create: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock("@/lib/db", () => ({
  db: mockDb,
  isDatabaseConfigured: () => true,
}));

import { GeminiService } from "@/lib/ai/gemini-service";
import { AiToolRegistry } from "@/lib/ai/ai-tool-registry";
import { AiExecutionService } from "@/lib/ai/ai-execution-service";
import { buildLocalAgentFallbackResponse } from "@/lib/ai/local-assistant-fallback";
import type { AuthorizedAiActor } from "@/lib/ai/ai-permission-service";

const baseBusinessActor: AuthorizedAiActor = {
  agentType: "BUSINESS_ADMIN",
  userId: "user-biz-1",
  userName: "Maya",
  organizationId: "org-1",
  memberId: "mem-1",
  permissions: ["complaints.view", "complaints.assign", "ai.approvals.review"],
  modelName: "gemini-2.5-flash",
  autonomyLevel: 1,
  autoClassify: true,
  autoRoute: false,
  autoDraftReply: true,
  customToneInstructions: null,
};

describe("Centralized Gemini AI Engine & 3-Level Autonomy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.GEMINI_API_KEY;
  });

  it("throws structured 503 error when GEMINI_API_KEY is not configured", async () => {
    expect(GeminiService.isConfigured()).toBe(false);
    await expect(
      GeminiService.generateText({
        systemInstruction: "Test",
        prompt: "Hello",
      })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "GEMINI_NOT_CONFIGURED",
    });
  });

  it("rejects non-allowlisted tools (e.g., arbitrary SQL or shell)", async () => {
    expect(AiToolRegistry.getTool("run_raw_sql")).toBeNull();
    await expect(
      AiExecutionService.executeTool({
        actor: baseBusinessActor,
        toolName: "run_raw_sql",
        rawArgs: { query: "DROP TABLE users;" },
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("blocks Level-2 automation when org autonomyLevel is 1", async () => {
    mockDb.aiExecutionLog.findUnique.mockResolvedValue(null);
    const result = await AiExecutionService.executeTool({
      actor: { ...baseBusinessActor, autonomyLevel: 1 },
      toolName: "auto_assign_complaint",
      rawArgs: {
        complaintId: "comp-1",
        memberId: "mem-2",
        reason: "Routing to delivery lead",
      },
    });
    expect(result.executed).toBe(false);
    expect(result.status).toBe("BLOCKED");
  });

  it("queues Level-3 refund proposal for human approval instead of executing", async () => {
    mockDb.aiExecutionLog.findUnique.mockResolvedValue(null);
    mockDb.aiActionApproval.create.mockResolvedValue({
      id: "appr-1",
      status: "PENDING",
    });

    const result = await AiExecutionService.executeTool({
      actor: { ...baseBusinessActor, autonomyLevel: 2 },
      toolName: "propose_refund_or_compensation",
      rawArgs: {
        complaintId: "comp-1",
        amountUsd: 45,
        rationale: "Cold-chain order spoiled after 9-hour North Hub delay.",
      },
    });

    expect(result.executed).toBe(false);
    expect(result.requiresApproval).toBe(true);
    expect(result.status).toBe("PENDING_APPROVAL");
    expect(result.approvalId).toBe("appr-1");
  });

  it("prevents duplicate AI execution via idempotencyKey", async () => {
    mockDb.aiExecutionLog.findUnique.mockResolvedValue({
      id: "exec-existing",
      status: "SUCCESS",
    });

    const result = await AiExecutionService.executeTool({
      actor: baseBusinessActor,
      toolName: "propose_refund_or_compensation",
      rawArgs: {
        complaintId: "comp-1",
        amountUsd: 45,
        rationale: "Duplicate attempt",
      },
      idempotencyKey: "dup-key-123",
    });

    expect(result.executed).toBe(false);
    expect(result.status).toBe("DUPLICATE_SKIPPED");
  });

  it("generates a confirmation-ready customer draft complaint in local fallback mode", () => {
    const res = buildLocalAgentFallbackResponse({
      agentType: "CUSTOMER",
      message: "Help me file a complaint about delayed parcel delivery at SwiftCart.",
      contextData: {
        ownComplaints: [],
        availableBusinesses: [
          {
            id: "org-swiftcart",
            name: "SwiftCart Logistics",
            industry: "Logistics",
            branches: [{ id: "br-1", name: "North Hub" }],
            complaintCategories: [{ id: "cat-1", name: "Delayed Delivery" }],
          },
        ],
      },
    });

    expect(res.draftComplaint).not.toBeNull();
    expect(res.draftComplaint?.organizationId).toBe("org-swiftcart");
    expect(res.draftComplaint?.requiresConfirmation).toBe(true);
    expect(res.verifiedFacts.length).toBeGreaterThan(0);
  });
});
