import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  toolCategoryValidator,
  toolConditionValidator,
} from "./schema";
import { requireAuthenticatedUser } from "./lib/auth";
import {
  getEffectiveOccupiedRange,
  getMinAllowedStartDate,
  getTodayIsoDate,
  getToolAvailability,
  toPublicToolListing,
  validateToolFields,
  type LoanStatus,
} from "./lib/domain";
import { assertCanDeleteTool, assertCanEditTool } from "./lib/rbac";

/**
 * Unauthenticated public endpoint for `/`.
 * Enforces strict data minimization at the query boundary:
 * - Never reads `users`
 * - Only returns currently available tools (excludes both active and overdue unreturned loans)
 * - Emits strictly `{ id, name, category }`
 */
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const today = getTodayIsoDate(now);
    const overdueCutoff = getMinAllowedStartDate(now);
    const [tools, approvedLoans] = await Promise.all([
      ctx.db.query("tools").order("desc").collect(),
      ctx.db
        .query("loans")
        .withIndex("by_status", (q) => q.eq("status", "approved"))
        .collect(),
    ]);

    const approvedByTool = new Map<
      string,
      Array<{ status: LoanStatus; startDate: string; endDate: string }>
    >();
    for (const loan of approvedLoans) {
      const key = String(loan.toolId);
      const list = approvedByTool.get(key) ?? [];
      list.push({
        status: loan.status,
        startDate: loan.startDate,
        endDate: loan.endDate,
      });
      approvedByTool.set(key, list);
    }

    return tools
      .filter((tool) => {
        const toolLoans = approvedByTool.get(String(tool._id)) ?? [];
        return (
          getToolAvailability(toolLoans, today, overdueCutoff) === "available"
        );
      })
      .map((tool) => toPublicToolListing(tool));
  },
});

export const listAuthenticated = query({
  args: {
    category: v.optional(toolCategoryValidator),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const now = Date.now();
    const today = getTodayIsoDate(now);
    const overdueCutoff = getMinAllowedStartDate(now);

    const tools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
          .order("desc")
          .collect()
      : await ctx.db.query("tools").order("desc").collect();

    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();

    const loansByTool = new Map<
      string,
      Array<{ status: LoanStatus; startDate: string; endDate: string }>
    >();
    for (const loan of approvedLoans) {
      const key = String(loan.toolId);
      const list = loansByTool.get(key) ?? [];
      list.push({
        status: loan.status,
        startDate: loan.startDate,
        endDate: loan.endDate,
      });
      loansByTool.set(key, list);
    }

    const ownerIds = Array.from(new Set(tools.map((t) => t.ownerId)));
    const ownerDocs = await Promise.all(ownerIds.map((id) => ctx.db.get(id)));
    const ownerMap = new Map(
      ownerDocs
        .filter((u): u is NonNullable<typeof u> => u !== null)
        .map((u) => [String(u._id), u])
    );

    return tools.map((tool) => {
      const toolLoans = loansByTool.get(String(tool._id)) ?? [];
      const availability = getToolAvailability(toolLoans, today, overdueCutoff);
      const owner = ownerMap.get(String(tool.ownerId));

      return {
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        shortDescription: tool.shortDescription,
        availability,
        bookedRanges: toolLoans
          .map((loan) =>
            getEffectiveOccupiedRange(loan, today, overdueCutoff)
          )
          .sort((a, b) => a.startDate.localeCompare(b.startDate)),
        ownerId: tool.ownerId,
        ownerDisplayName: owner?.displayName ?? "Community Member",
        ownerIsTrustedLender: owner?.isTrustedLender ?? false,
        isOwner: tool.ownerId === actor._id,
        canDelete: actor.role === "admin" || tool.ownerId === actor._id,
        createdAt: tool.createdAt,
      };
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const actor = await requireAuthenticatedUser(ctx);
    const now = Date.now();
    const today = getTodayIsoDate(now);
    const overdueCutoff = getMinAllowedStartDate(now);

    const [myTools, incomingLoans] = await Promise.all([
      ctx.db
        .query("tools")
        .withIndex("by_owner", (q) => q.eq("ownerId", actor._id))
        .order("desc")
        .collect(),
      ctx.db
        .query("loans")
        .withIndex("by_owner", (q) => q.eq("ownerId", actor._id))
        .collect(),
    ]);

    return myTools.map((tool) => {
      const toolLoans = incomingLoans.filter((l) => l.toolId === tool._id);
      const pendingCount = toolLoans.filter(
        (l) => l.status === "pending"
      ).length;
      const availability = getToolAvailability(toolLoans, today, overdueCutoff);

      return {
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        shortDescription: tool.shortDescription,
        availability,
        pendingRequestCount: pendingCount,
        createdAt: tool.createdAt,
        updatedAt: tool.updatedAt,
      };
    });
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const actor = await requireAuthenticatedUser(ctx);
    const validated = validateToolFields(args);
    const now = Date.now();

    return await ctx.db.insert("tools", {
      ownerId: actor._id,
      name: validated.name,
      category: validated.category,
      condition: validated.condition,
      shortDescription: validated.shortDescription,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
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

    assertCanEditTool(actor, tool);
    const validated = validateToolFields(args);

    await ctx.db.patch(tool._id, {
      name: validated.name,
      category: validated.category,
      condition: validated.condition,
      shortDescription: validated.shortDescription,
      updatedAt: Date.now(),
    });

    return tool._id;
  },
});

export const remove = mutation({
  args: {
    toolId: v.id("tools"),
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

    assertCanDeleteTool(actor, tool);

    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", tool._id))
      .collect();

    const hasActiveApprovedLoan = existingLoans.some(
      (loan) => loan.status === "approved"
    );
    if (hasActiveApprovedLoan && actor.role !== "admin") {
      throw new ConvexError({
        code: "CONFLICT",
        message:
          "Mark active approved loans as returned before deleting this listing.",
      });
    }

    const loansToCancel = existingLoans.filter((loan) =>
      actor.role === "admin"
        ? loan.status === "pending" || loan.status === "approved"
        : loan.status === "pending"
    );

    const now = Date.now();
    const ownerDoc = await ctx.db.get(tool.ownerId);
    const lenderDisplayName = ownerDoc?.displayName ?? "Community Member";

    for (const loan of loansToCancel) {
      const borrowerDoc = await ctx.db.get(loan.borrowerId);
      const borrowerDisplayName =
        borrowerDoc?.displayName ?? "Community Member";

      // Preserve toolNameSnapshot and toolCategorySnapshot on the loan record
      await ctx.db.patch(loan._id, {
        status: "cancelled",
        updatedAt: now,
      });

      await ctx.db.insert("automationEvents", {
        loanId: loan._id,
        eventType: "request_notification_queued",
        workflowName: "request-notification",
        summary:
          actor.role === "admin"
            ? "Listing removed by admin — loan cancelled"
            : "Listing removed by owner — pending request cancelled",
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
          recipientRole: actor.role === "admin" ? "both" : "borrower",
          toolName: loan.toolNameSnapshot,
          toolCategory: loan.toolCategorySnapshot,
          startDate: loan.startDate,
          endDate: loan.endDate,
          borrowerDisplayName,
          lenderDisplayName,
          occurredAt: now,
        }
      );
    }

    await ctx.db.delete(tool._id);
    return {
      deletedToolId: tool._id,
      cancelledLoanCount: loansToCancel.length,
    };
  },
});
