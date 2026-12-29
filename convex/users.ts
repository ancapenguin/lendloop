import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  extractDisplayNameFromIdentity,
  getOptionalCurrentUser,
  parseAdminClerkIds,
  requireAdmin,
  requireAuthIdentity,
  resolveRoleFromIdentity,
} from "./lib/auth";
import type { UserRole } from "./lib/domain";
import { assertCanSetTrustedLender } from "./lib/rbac";

export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireAuthIdentity(ctx);
    const now = Date.now();
    const role = resolveRoleFromIdentity(identity);
    const displayName = extractDisplayNameFromIdentity(identity);

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        displayName,
        role,
        updatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      displayName,
      role,
      isTrustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalCurrentUser(ctx);
    if (!user) {
      return null;
    }
    return {
      _id: user._id,
      displayName: user.displayName,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

export const listUsersForAdmin = query({
  args: {},
  handler: async (ctx) => {
    const actor = await requireAdmin(ctx);
    const adminClerkIds = parseAdminClerkIds(process.env.ADMIN_CLERK_IDS);

    const [users, tools] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("tools").collect(),
    ]);

    const listingCounts = new Map<string, number>();
    for (const tool of tools) {
      const key = String(tool.ownerId);
      listingCounts.set(key, (listingCounts.get(key) ?? 0) + 1);
    }

    return users
      .map((u) => {
        const effectiveRole: UserRole =
          u._id === actor._id
            ? actor.role
            : adminClerkIds.has(u.clerkId)
              ? "admin"
              : u.role;
        return {
          _id: u._id,
          displayName: u.displayName,
          role: effectiveRole,
          isTrustedLender: u.isTrustedLender,
          listingCount: listingCounts.get(String(u._id)) ?? 0,
          createdAt: u.createdAt,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    isTrustedLender: v.boolean(),
  },
  handler: async (ctx, args) => {
    const actor = await requireAdmin(ctx);
    assertCanSetTrustedLender(actor);

    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "User not found.",
      });
    }

    await ctx.db.patch(target._id, {
      isTrustedLender: args.isTrustedLender,
      updatedAt: Date.now(),
    });

    return {
      userId: target._id,
      isTrustedLender: args.isTrustedLender,
    };
  },
});
