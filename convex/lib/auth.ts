import { ConvexError } from "convex/values";
import type { UserIdentity } from "convex/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import type { UserRole } from "./domain";
import { assertAdmin } from "./rbac";

export type AuthCtx = QueryCtx | MutationCtx;

export function parseAdminClerkIds(
  adminClerkIdsEnv = process.env.ADMIN_CLERK_IDS
): Set<string> {
  if (!adminClerkIdsEnv) {
    return new Set();
  }
  return new Set(
    adminClerkIdsEnv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

/**
 * Resolves the caller's live role directly from verified Clerk JWT claims
 * (`role`, `publicMetadata.role`, `public_metadata.role`, `metadata.role`)
 * or the optional `ADMIN_CLERK_IDS` dev bootstrap list.
 */
export function resolveRoleFromIdentity(
  identity: UserIdentity,
  adminClerkIdsEnv = process.env.ADMIN_CLERK_IDS
): UserRole {
  const claims = identity as Record<string, unknown>;

  if (claims.role === "admin") {
    return "admin";
  }

  const publicMetadataCamel = claims.publicMetadata as
    | Record<string, unknown>
    | undefined;
  if (publicMetadataCamel?.role === "admin") {
    return "admin";
  }

  const publicMetadataSnake = claims.public_metadata as
    | Record<string, unknown>
    | undefined;
  if (publicMetadataSnake?.role === "admin") {
    return "admin";
  }

  const metadata = claims.metadata as Record<string, unknown> | undefined;
  if (metadata?.role === "admin") {
    return "admin";
  }

  if (parseAdminClerkIds(adminClerkIdsEnv).has(identity.subject)) {
    return "admin";
  }

  return "user";
}

/**
 * Applies the live verified JWT role to a user record, overriding any
 * potentially stale persisted DB role. If admin privileges were revoked in
 * Clerk, the user immediately loses admin access even if `users.role` in
 * Convex still says `"admin"`.
 */
export function applyLiveIdentityRole<T extends { role: UserRole }>(
  user: T,
  identity: UserIdentity,
  adminClerkIdsEnv = process.env.ADMIN_CLERK_IDS
): T {
  const effectiveRole = resolveRoleFromIdentity(identity, adminClerkIdsEnv);
  if (user.role === effectiveRole) {
    return user;
  }
  return {
    ...user,
    role: effectiveRole,
  };
}

export function extractDisplayNameFromIdentity(identity: UserIdentity): string {
  const candidate =
    identity.name ??
    identity.nickname ??
    identity.givenName ??
    `Member ${identity.subject.slice(-4)}`;
  return candidate.trim().slice(0, 60) || "Community Member";
}

export async function requireAuthIdentity(
  ctx: AuthCtx
): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new ConvexError({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
  }
  return identity;
}

export async function getOptionalCurrentUser(
  ctx: AuthCtx
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();

  if (!user) {
    return null;
  }

  return applyLiveIdentityRole(user, identity);
}

export async function requireAuthenticatedUser(
  ctx: AuthCtx
): Promise<Doc<"users">> {
  const identity = await requireAuthIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();

  if (!user) {
    throw new ConvexError({
      code: "USER_NOT_SYNCED",
      message: "Account profile is still syncing. Please retry in a moment.",
    });
  }

  return applyLiveIdentityRole(user, identity);
}

export async function requireAdmin(ctx: AuthCtx): Promise<Doc<"users">> {
  const user = await requireAuthenticatedUser(ctx);
  assertAdmin(user);
  return user;
}
