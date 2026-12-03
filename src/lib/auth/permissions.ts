export const PERMISSIONS = {
  ORG_VIEW: "org.view",
  ORG_MANAGE: "org.manage",
  BRANCHES_MANAGE: "branches.manage",
  DEPARTMENTS_MANAGE: "departments.manage",
  TEAM_MANAGE: "team.manage",
  COMPLAINTS_VIEW: "complaints.view",
  COMPLAINTS_MANAGE: "complaints.manage",
  COMPLAINTS_ASSIGN: "complaints.assign",
  COMPLAINTS_REPLY: "complaints.reply",
  SLA_MANAGE: "sla.manage",
  FEEDBACK_VIEW: "feedback.view",
  REPORTS_VIEW: "reports.view",
  PREVENTION_VIEW: "prevention.view",
  PREVENTION_APPROVE: "prevention.approve",
  PREVENTION_TASKS_MANAGE: "prevention.tasks.manage",
  AI_CONFIG_MANAGE: "ai.config.manage",
  AI_APPROVALS_REVIEW: "ai.approvals.review",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_DEFS: Array<{
  key: PermissionKey;
  name: string;
  module: string;
  description: string;
}> = [
  { key: PERMISSIONS.ORG_VIEW, name: "View Organization", module: "organization", description: "View business profile and workspace details" },
  { key: PERMISSIONS.ORG_MANAGE, name: "Manage Organization", module: "organization", description: "Edit business profile and general settings" },
  { key: PERMISSIONS.BRANCHES_MANAGE, name: "Manage Branches", module: "organization", description: "Create, update, and deactivate branches" },
  { key: PERMISSIONS.DEPARTMENTS_MANAGE, name: "Manage Departments", module: "organization", description: "Create, update, and deactivate departments" },
  { key: PERMISSIONS.TEAM_MANAGE, name: "Manage Operational Team", module: "organization", description: "Invite staff, assign roles, and set team permissions" },
  { key: PERMISSIONS.COMPLAINTS_VIEW, name: "View Complaints", module: "complaints", description: "Read complaints within authorized scope" },
  { key: PERMISSIONS.COMPLAINTS_MANAGE, name: "Manage Complaints", module: "complaints", description: "Update status, priority, category, and internal notes" },
  { key: PERMISSIONS.COMPLAINTS_ASSIGN, name: "Assign Complaints", module: "complaints", description: "Assign or reassign complaints to operational team members" },
  { key: PERMISSIONS.COMPLAINTS_REPLY, name: "Reply to Customers", module: "complaints", description: "Send customer-facing complaint updates and responses" },
  { key: PERMISSIONS.SLA_MANAGE, name: "Manage SLA Rules", module: "complaints", description: "Configure response and resolution SLA thresholds" },
  { key: PERMISSIONS.FEEDBACK_VIEW, name: "View Feedback & CSAT", module: "feedback", description: "Access customer ratings and satisfaction analytics" },
  { key: PERMISSIONS.REPORTS_VIEW, name: "View Reports", module: "reports", description: "Generate and export business operations reports" },
  { key: PERMISSIONS.PREVENTION_VIEW, name: "View Prevention Center", module: "prevention", description: "Inspect recurring issues, root causes, and plans" },
  { key: PERMISSIONS.PREVENTION_APPROVE, name: "Approve Prevention Plans", module: "prevention", description: "Approve or reject preventive action plans" },
  { key: PERMISSIONS.PREVENTION_TASKS_MANAGE, name: "Manage Prevention Tasks", module: "prevention", description: "Create, assign, and complete preventive tasks" },
  { key: PERMISSIONS.AI_CONFIG_MANAGE, name: "Configure Business AI", module: "ai", description: "Adjust Business Admin AI autonomy and tone settings" },
  { key: PERMISSIONS.AI_APPROVALS_REVIEW, name: "Review AI Level-3 Actions", module: "ai", description: "Approve or reject sensitive AI action proposals" },
];

export const SYSTEM_ROLE_CODES = {
  ORG_OWNER: "ORG_OWNER",
  ORG_ADMIN: "ORG_ADMIN",
  OPS_LEAD: "OPS_LEAD",
  OPS_STAFF: "OPS_STAFF",
} as const;

export const SYSTEM_ROLE_PERMISSIONS: Record<string, PermissionKey[]> = {
  [SYSTEM_ROLE_CODES.ORG_OWNER]: Object.values(PERMISSIONS),
  [SYSTEM_ROLE_CODES.ORG_ADMIN]: Object.values(PERMISSIONS),
  [SYSTEM_ROLE_CODES.OPS_LEAD]: [
    PERMISSIONS.ORG_VIEW,
    PERMISSIONS.COMPLAINTS_VIEW,
    PERMISSIONS.COMPLAINTS_MANAGE,
    PERMISSIONS.COMPLAINTS_ASSIGN,
    PERMISSIONS.COMPLAINTS_REPLY,
    PERMISSIONS.FEEDBACK_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.PREVENTION_VIEW,
    PERMISSIONS.PREVENTION_TASKS_MANAGE,
  ],
  [SYSTEM_ROLE_CODES.OPS_STAFF]: [
    PERMISSIONS.ORG_VIEW,
    PERMISSIONS.COMPLAINTS_VIEW,
    PERMISSIONS.COMPLAINTS_MANAGE,
    PERMISSIONS.COMPLAINTS_REPLY,
    PERMISSIONS.FEEDBACK_VIEW,
    PERMISSIONS.PREVENTION_VIEW,
  ],
};

export function hasPermission(
  grantedPermissions: string[] | undefined,
  required: PermissionKey
): boolean {
  if (!grantedPermissions || grantedPermissions.length === 0) return false;
  return grantedPermissions.includes(required);
}
