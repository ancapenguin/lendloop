import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { requireAdmin, requireAuthenticatedUser } from "./lib/auth";
import {
  assertLoanCanBeApproved,
  assertNoDuplicatePendingRequest,
  assertValidLoanTransition,
  findConflictingApprovedLoan,
  getMinAllowedStartDate,
  getOverdueDays,
  getTodayIsoDate,
  isLoanOverdue,
  validateDateRange,
} from "./lib/domain";
import {
  assertCanCancelLoan,
  assertCanDecideLoan,
  assertCanRequestTool,
  assertCanViewAllLoans,
} from "./lib/rbac";
import { executeIdempotently } from "./lib/idempotency";

async function hydrateLoans(ctx: QueryCtx, loans: Doc<"loans">[]) {
  const overdueCutoff = getMinAllowedStartDate();
  const userIds = Array.from(
    new Set(loans.flatMap((l) => [l.ownerId, l.borrowerId]))
  );
  const userDocs = await Promise.all(userIds.map((id) => ctx.db.get(id)));
  const userMap = new Map(
    userDocs
      .filter((u): u is NonNullable<typeof u> => u !== null)
      .map((u) => [String(u._id), u])
  );

  const eventsList = await Promise.all(
    loans.map((loan) =>
      ctx.db
        .query("automationEvents")
        .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
        .order("desc")
        .take(5)
    )
  );

  return loans
    .map((loan, index) => {
      const owner = userMap.get(String(loan.ownerId));
      const borrower = userMap.get(String(loan.borrowerId));
      const overdue = isLoanOverdue(loan, overdueCutoff);

      return {
        _id: loan._id,
        toolId: loan.toolId,
        toolName: loan.toolNameSnapshot,
        toolCategory: loan.toolCategorySnapshot,
        ownerId: loan.ownerId,
        ownerDisplayName: owner?.displayName ?? "Community Member",
        ownerIsTrustedLender: owner?.isTrustedLender ?? false,
        borrowerId: loan.borrowerId,
        borrowerDisplayName: borrower?.displayName ?? "Community Member",
        startDate: loan.startDate,
        endDate: loan.endDate,
        status: loan.status,
        isOverdue: overdue,
        daysOverdue: getOverdueDays(loan, overdueCutoff),
        reminderCount: loan.reminderCount,
        lastReminderSentAt: loan.lastReminderSentAt ?? null,
        createdAt: loan.createdAt,
        updatedAt: loan.updatedAt,
        automationEvents: eventsList[index].map((ev) => ({
          _id: ev._id,
          eventType: ev.eventType,
          workflowName: ev.workflowName,
          summary: ev.summary,
          status: ev.status,
          createdAt: ev.createdAt,
        })),
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export const requestBorrow = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Tool listing not found.",
      });
    }

    assertCanRequestTool(actor, tool);

    const now = Date.now();
    const today = getTodayIsoDate(now);
    const minAllowedDate = getMinAllowedStartDate(now);
    const dateCheck = validateDateRange(args.startDate, args.endDate, {
      minStartDate: minAllowedDate,
    });
    if (!dateCheck.valid) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: dateCheck.error,
      });
    }

    const [approvedLoans, pendingLoans] = await Promise.all([
      ctx.db
        .query("loans")
        .withIndex("by_tool_status", (q) =>
          q.eq("toolId", tool._id).eq("status", "approved")
        )
        .collect(),
      ctx.db
        .query("loans")
        .withIndex("by_tool_status", (q) =>
          q.eq("toolId", tool._id).eq("status", "pending")
        )
        .collect(),
    ]);

    assertNoDuplicatePendingRequest(
      pendingLoans.map((l) => ({
        toolId: String(l.toolId),
        borrowerId: String(l.borrowerId),
        status: l.status,
      })),
      String(tool._id),
      String(actor._id)
    );

    const conflicting = findConflictingApprovedLoan(
      args.startDate,
      args.endDate,
      approvedLoans,
      today,
      minAllowedDate
    );
    if (conflicting) {
      const overdueNote = isLoanOverdue(conflicting, minAllowedDate)
        ? " (currently overdue and unreturned)"
        : "";
      throw new ConvexError({
        code: "DATE_CONFLICT",
        message: `This tool is already booked from ${conflicting.startDate} to ${conflicting.endDate}${overdueNote}.`,
      });
    }

    const owner = await ctx.db.get(tool.ownerId);

    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      toolNameSnapshot: tool.name,
      toolCategorySnapshot: tool.category,
      ownerId: tool.ownerId,
      borrowerId: actor._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      reminderCount: 0,
    });

    await ctx.db.insert("automationEvents", {
      loanId,
      eventType: "request_notification_queued",
      workflowName: "request-notification",
      summary: "Borrow request notification queued for n8n",
      status: "queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.automations.dispatchLoanNotification,
      {
        eventId: `loan:${loanId}:pending:${now}`,
        loanId,
        status: "pending",
        recipientRole: "lender",
        toolName: tool.name,
        toolCategory: tool.category,
        startDate: args.startDate,
        endDate: args.endDate,
        borrowerDisplayName: actor.displayName,
        lenderDisplayName: owner?.displayName ?? "Community Member",
        occurredAt: now,
      }
    );

    return loanId;
  },
});

export const approveRequest = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Borrow request not found.",
      });
    }

    const now = Date.now();
    const today = getTodayIsoDate(now);
    const minAllowedDate = getMinAllowedStartDate(now);
    assertCanDecideLoan(actor, loan);
    assertLoanCanBeApproved(loan, minAllowedDate);

    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_status", (q) =>
        q.eq("toolId", loan.toolId).eq("status", "approved")
      )
      .collect();

    const otherApproved = approvedLoans.filter(
      (other) => other._id !== loan._id
    );
    const conflicting = findConflictingApprovedLoan(
      loan.startDate,
      loan.endDate,
      otherApproved,
      today,
      minAllowedDate
    );
    if (conflicting) {
      const overdueNote = isLoanOverdue(conflicting, minAllowedDate)
        ? " — overdue and unreturned"
        : "";
      throw new ConvexError({
        code: "DATE_CONFLICT",
        message: `Cannot approve: overlaps with approved loan (${conflicting.startDate} to ${conflicting.endDate}${overdueNote}).`,
      });
    }

    const borrower = await ctx.db.get(loan.borrowerId);

    await ctx.db.patch(loan._id, {
      status: "approved",
      approvedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "request_notification_queued",
      workflowName: "request-notification",
      summary: "Approval notification queued for n8n",
      status: "queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.automations.dispatchLoanNotification,
      {
        eventId: `loan:${loan._id}:approved:${now}`,
        loanId: loan._id,
        status: "approved",
        recipientRole: "borrower",
        toolName: loan.toolNameSnapshot,
        toolCategory: loan.toolCategorySnapshot,
        startDate: loan.startDate,
        endDate: loan.endDate,
        borrowerDisplayName: borrower?.displayName ?? "Community Member",
        lenderDisplayName: actor.displayName,
        occurredAt: now,
      }
    );

    return { loanId: loan._id, status: "approved" as const };
  },
});

export const declineRequest = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Borrow request not found.",
      });
    }

    assertCanDecideLoan(actor, loan);
    assertValidLoanTransition(loan.status, "declined");

    const borrower = await ctx.db.get(loan.borrowerId);
    const now = Date.now();

    await ctx.db.patch(loan._id, {
      status: "declined",
      declinedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "request_notification_queued",
      workflowName: "request-notification",
      summary: "Decline notification queued for n8n",
      status: "queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.automations.dispatchLoanNotification,
      {
        eventId: `loan:${loan._id}:declined:${now}`,
        loanId: loan._id,
        status: "declined",
        recipientRole: "borrower",
        toolName: loan.toolNameSnapshot,
        toolCategory: loan.toolCategorySnapshot,
        startDate: loan.startDate,
        endDate: loan.endDate,
        borrowerDisplayName: borrower?.displayName ?? "Community Member",
        lenderDisplayName: actor.displayName,
        occurredAt: now,
      }
    );

    return { loanId: loan._id, status: "declined" as const };
  },
});

export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Loan not found.",
      });
    }

    assertCanDecideLoan(actor, loan);
    assertValidLoanTransition(loan.status, "returned");

    const borrower = await ctx.db.get(loan.borrowerId);
    const now = Date.now();

    await ctx.db.patch(loan._id, {
      status: "returned",
      returnedAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "request_notification_queued",
      workflowName: "request-notification",
      summary: "Return confirmation queued for n8n",
      status: "queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.automations.dispatchLoanNotification,
      {
        eventId: `loan:${loan._id}:returned:${now}`,
        loanId: loan._id,
        status: "returned",
        recipientRole: "borrower",
        toolName: loan.toolNameSnapshot,
        toolCategory: loan.toolCategorySnapshot,
        startDate: loan.startDate,
        endDate: loan.endDate,
        borrowerDisplayName: borrower?.displayName ?? "Community Member",
        lenderDisplayName: actor.displayName,
        occurredAt: now,
      }
    );

    return { loanId: loan._id, status: "returned" as const };
  },
});

export const cancelRequest = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Borrow request not found.",
      });
    }

    assertCanCancelLoan(actor, loan);
    assertValidLoanTransition(loan.status, "cancelled");

    const owner = await ctx.db.get(loan.ownerId);
    const now = Date.now();

    await ctx.db.patch(loan._id, {
      status: "cancelled",
      updatedAt: now,
    });

    await ctx.db.insert("automationEvents", {
      loanId: loan._id,
      eventType: "request_notification_queued",
      workflowName: "request-notification",
      summary: "Cancellation notification queued for n8n",
      status: "queued",
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.automations.dispatchLoanNotification,
      {
        eventId: `loan:${loan._id}:cancelled:${now}`,
        loanId: loan._id,
        status: "cancelled",
        recipientRole: "lender",
        toolName: loan.toolNameSnapshot,
        toolCategory: loan.toolCategorySnapshot,
        startDate: loan.startDate,
        endDate: loan.endDate,
        borrowerDisplayName: actor.displayName,
        lenderDisplayName: owner?.displayName ?? "Community Member",
        occurredAt: now,
      }
    );

    return { loanId: loan._id, status: "cancelled" as const };
  },
});

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", actor._id))
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const actor = await requireAuthenticatedUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", actor._id))
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listAllForAdmin = query({
  args: {},
  handler: async (ctx) => {
    const actor = await requireAdmin(ctx);
    assertCanViewAllLoans(actor);
    const loans = await ctx.db.query("loans").collect();
    return await hydrateLoans(ctx, loans);
  },
});

/**
 * Internal query backing GET /api/n8n/overdue-loans.
 * Emits ONLY minimal reminder fields (no email, no clerkId, no internal notes).
 */
export const getOverdueLoansInternal = internalQuery({
  args: {
    todayIso: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const overdueCutoff = args.todayIso ?? getMinAllowedStartDate();
    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();

    const overdueLoans = approvedLoans.filter((loan) =>
      isLoanOverdue(loan, overdueCutoff)
    );

    const userIds = Array.from(
      new Set(overdueLoans.flatMap((l) => [l.ownerId, l.borrowerId]))
    );
    const users = await Promise.all(userIds.map((id) => ctx.db.get(id)));
    const userMap = new Map(
      users
        .filter((u): u is NonNullable<typeof u> => u !== null)
        .map((u) => [String(u._id), u])
    );

    return overdueLoans.map((loan) => ({
      loanId: loan._id,
      toolName: loan.toolNameSnapshot,
      toolCategory: loan.toolCategorySnapshot,
      startDate: loan.startDate,
      endDate: loan.endDate,
      daysOverdue: getOverdueDays(loan, overdueCutoff),
      borrowerDisplayName:
        userMap.get(String(loan.borrowerId))?.displayName ?? "Borrower",
      lenderDisplayName:
        userMap.get(String(loan.ownerId))?.displayName ?? "Lender",
      reminderCount: loan.reminderCount,
      lastReminderSentAt: loan.lastReminderSentAt ?? null,
    }));
  },
});

export const recordReminderStatusInternal = internalMutation({
  args: {
    loanId: v.string(),
    idempotencyKey: v.string(),
    status: v.union(v.literal("delivered"), v.literal("failed")),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedLoanId = ctx.db.normalizeId("loans", args.loanId);
    if (!normalizedLoanId) {
      return { ok: false as const, errorCode: "INVALID_LOAN_ID" as const };
    }

    const loan = await ctx.db.get(normalizedLoanId);
    if (!loan) {
      return { ok: false as const, errorCode: "NOT_FOUND" as const };
    }

    if (loan.status !== "approved") {
      return {
        ok: true as const,
        recorded: false,
        duplicate: false,
        skipped: true as const,
        reason: "loan_not_approved" as const,
      };
    }

    const now = Date.now();
    const execution = await executeIdempotently({
      key: args.idempotencyKey,
      endpoint: "/api/n8n/reminder-status",
      loanId: String(loan._id),
      outcome: args.status,
      summary: args.summary,
      nowMs: now,
      store: {
        getKey: async (key) => {
          const found = await ctx.db
            .query("idempotencyKeys")
            .withIndex("by_key", (q) => q.eq("key", key))
            .unique();
          if (!found) {
            return null;
          }
          return {
            key: found.key,
            endpoint: found.endpoint,
            loanId: found.loanId ? String(found.loanId) : undefined,
            status: found.status ?? "delivered",
            processedAt: found.processedAt,
            resultSummary: found.resultSummary,
          };
        },
        upsertKey: async (entry) => {
          const existing = await ctx.db
            .query("idempotencyKeys")
            .withIndex("by_key", (q) => q.eq("key", entry.key))
            .unique();
          if (existing) {
            await ctx.db.patch(existing._id, {
              status: entry.status,
              processedAt: entry.processedAt,
              resultSummary: entry.resultSummary,
            });
          } else {
            await ctx.db.insert("idempotencyKeys", {
              key: entry.key,
              endpoint: entry.endpoint,
              loanId: loan._id,
              status: entry.status,
              processedAt: entry.processedAt,
              resultSummary: entry.resultSummary,
            });
          }
        },
      },
      run: async () => {
        if (args.status === "delivered") {
          await ctx.db.patch(loan._id, {
            lastReminderSentAt: now,
            reminderCount: loan.reminderCount + 1,
            updatedAt: now,
          });
        }

        await ctx.db.insert("automationEvents", {
          loanId: loan._id,
          eventType:
            args.status === "delivered"
              ? "overdue_reminder_sent"
              : "overdue_reminder_failed",
          workflowName: "overdue-reminders",
          summary: args.summary.slice(0, 160),
          status: args.status,
          idempotencyKey: args.idempotencyKey,
          createdAt: now,
        });
        return { recorded: true };
      },
    });

    return {
      ok: true as const,
      duplicate: execution.duplicate,
      recorded: !execution.duplicate,
      skipped: false as const,
    };
  },
});

export const recordNotificationStatusInternal = internalMutation({
  args: {
    loanId: v.string(),
    idempotencyKey: v.string(),
    status: v.union(v.literal("delivered"), v.literal("failed")),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedLoanId = ctx.db.normalizeId("loans", args.loanId);
    if (!normalizedLoanId) {
      return { ok: false as const, errorCode: "INVALID_LOAN_ID" as const };
    }

    const loan = await ctx.db.get(normalizedLoanId);
    if (!loan) {
      return { ok: false as const, errorCode: "NOT_FOUND" as const };
    }

    const now = Date.now();
    const execution = await executeIdempotently({
      key: args.idempotencyKey,
      endpoint: "/api/n8n/notification-status",
      loanId: String(loan._id),
      outcome: args.status,
      summary: args.summary,
      nowMs: now,
      store: {
        getKey: async (key) => {
          const found = await ctx.db
            .query("idempotencyKeys")
            .withIndex("by_key", (q) => q.eq("key", key))
            .unique();
          if (!found) {
            return null;
          }
          return {
            key: found.key,
            endpoint: found.endpoint,
            loanId: found.loanId ? String(found.loanId) : undefined,
            status: found.status ?? "delivered",
            processedAt: found.processedAt,
            resultSummary: found.resultSummary,
          };
        },
        upsertKey: async (entry) => {
          const existing = await ctx.db
            .query("idempotencyKeys")
            .withIndex("by_key", (q) => q.eq("key", entry.key))
            .unique();
          if (existing) {
            await ctx.db.patch(existing._id, {
              status: entry.status,
              processedAt: entry.processedAt,
              resultSummary: entry.resultSummary,
            });
          } else {
            await ctx.db.insert("idempotencyKeys", {
              key: entry.key,
              endpoint: entry.endpoint,
              loanId: loan._id,
              status: entry.status,
              processedAt: entry.processedAt,
              resultSummary: entry.resultSummary,
            });
          }
        },
      },
      run: async () => {
        await ctx.db.insert("automationEvents", {
          loanId: loan._id,
          eventType:
            args.status === "delivered"
              ? "notification_dispatched"
              : "notification_failed",
          workflowName: "request-notification",
          summary: args.summary.slice(0, 160),
          status: args.status,
          idempotencyKey: args.idempotencyKey,
          createdAt: now,
        });
        return { recorded: true };
      },
    });

    return {
      ok: true as const,
      duplicate: execution.duplicate,
      recorded: !execution.duplicate,
    };
  },
});
