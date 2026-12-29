import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const toolCategoryValidator = v.union(
  v.literal("power tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("other")
);

export const toolConditionValidator = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("fair")
);

export const userRoleValidator = v.union(
  v.literal("admin"),
  v.literal("user")
);

export const loanStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("returned"),
  v.literal("cancelled")
);

export const automationEventTypeValidator = v.union(
  v.literal("request_notification_queued"),
  v.literal("notification_dispatched"),
  v.literal("notification_failed"),
  v.literal("overdue_reminder_sent"),
  v.literal("overdue_reminder_failed")
);

export const automationEventStatusValidator = v.union(
  v.literal("queued"),
  v.literal("delivered"),
  v.literal("failed")
);

export default defineSchema({
  // Data minimization: Clerk holds user PII (email/phone). Convex only stores
  // the Clerk subject ID, display label, RBAC role, and Trusted Lender badge.
  users: defineTable({
    clerkId: v.string(),
    displayName: v.string(),
    role: userRoleValidator,
    isTrustedLender: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"]),

  loans: defineTable({
    toolId: v.id("tools"),
    toolNameSnapshot: v.string(),
    toolCategorySnapshot: toolCategoryValidator,
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(), // YYYY-MM-DD
    endDate: v.string(),   // YYYY-MM-DD
    status: loanStatusValidator,
    createdAt: v.number(),
    updatedAt: v.number(),
    approvedAt: v.optional(v.number()),
    declinedAt: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    lastReminderSentAt: v.optional(v.number()),
    reminderCount: v.number(),
  })
    .index("by_tool", ["toolId"])
    .index("by_tool_status", ["toolId", "status"])
    .index("by_owner", ["ownerId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_status", ["status"]),

  // Tracks automation activity surfaced per loan in the authenticated UI.
  automationEvents: defineTable({
    loanId: v.id("loans"),
    eventType: automationEventTypeValidator,
    workflowName: v.string(),
    summary: v.string(),
    status: automationEventStatusValidator,
    idempotencyKey: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_loan", ["loanId"]),

  // Prevents duplicate side-effects when n8n retries HTTP write-backs.
  idempotencyKeys: defineTable({
    key: v.string(),
    endpoint: v.string(),
    loanId: v.optional(v.id("loans")),
    status: v.optional(v.union(v.literal("delivered"), v.literal("failed"))),
    processedAt: v.number(),
    resultSummary: v.string(),
  }).index("by_key", ["key"]),
});
