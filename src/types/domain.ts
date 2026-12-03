export const APP_MODULES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  BUSINESS_ADMIN: "BUSINESS_ADMIN",
  CUSTOMER: "CUSTOMER",
} as const;

export type AppModule = (typeof APP_MODULES)[keyof typeof APP_MODULES];

export const PLATFORM_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  STANDARD: "STANDARD",
} as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[keyof typeof PLATFORM_ROLES];

export const ORG_STATUSES = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;

export type OrgStatus = (typeof ORG_STATUSES)[keyof typeof ORG_STATUSES];

export const COMPLAINT_STATUSES = {
  SUBMITTED: "SUBMITTED",
  TRIAGED: "TRIAGED",
  IN_PROGRESS: "IN_PROGRESS",
  WAITING_CUSTOMER: "WAITING_CUSTOMER",
  ESCALATED: "ESCALATED",
  RESOLVED: "RESOLVED",
  CLOSED: "CLOSED",
} as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[keyof typeof COMPLAINT_STATUSES];

export const COMPLAINT_PRIORITIES = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;

export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[keyof typeof COMPLAINT_PRIORITIES];

export const AI_AUTONOMY_LEVELS = {
  LEVEL_1_ANALYZE: 1,
  LEVEL_2_AUTOMATE: 2,
  LEVEL_3_APPROVAL_REQUIRED: 3,
} as const;

export type AiAutonomyLevel = (typeof AI_AUTONOMY_LEVELS)[keyof typeof AI_AUTONOMY_LEVELS];

export const AI_AGENT_TYPES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  BUSINESS_ADMIN: "BUSINESS_ADMIN",
  CUSTOMER: "CUSTOMER",
} as const;

export type AiAgentType = (typeof AI_AGENT_TYPES)[keyof typeof AI_AGENT_TYPES];
