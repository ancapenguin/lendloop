import { describe, expect, it } from "vitest";
import { ConvexError } from "convex/values";
import {
  AuthorizationError,
  assertAdmin,
  assertCanCancelLoan,
  assertCanDecideLoan,
  assertCanDeleteTool,
  assertCanEditTool,
  assertCanRequestTool,
  assertCanSetTrustedLender,
  assertCanViewAllLoans,
  type RbacActor,
} from "@convex/lib/rbac";
import {
  applyLiveIdentityRole,
  parseAdminClerkIds,
  resolveRoleFromIdentity,
} from "@convex/lib/auth";
import type { UserIdentity } from "convex/server";

const alice: RbacActor = { _id: "user_alice", role: "user" };
const bob: RbacActor = { _id: "user_bob", role: "user" };
const admin: RbacActor = { _id: "user_admin", role: "admin" };

const aliceTool = { ownerId: alice._id };
const aliceBobLoan = { ownerId: alice._id, borrowerId: bob._id };

describe("RBAC and ownership enforcement", () => {
  it("allows users to edit/delete only their own tools and throws ConvexError otherwise", () => {
    expect(() => assertCanEditTool(alice, aliceTool)).not.toThrow();
    expect(() => assertCanDeleteTool(alice, aliceTool)).not.toThrow();

    expect(() => assertCanEditTool(bob, aliceTool)).toThrow(AuthorizationError);
    expect(() => assertCanEditTool(bob, aliceTool)).toThrow(ConvexError);
    expect(() => assertCanDeleteTool(bob, aliceTool)).toThrow(ConvexError);
  });

  it("allows admins to delete any listing, view all loans, and set Trusted Lender", () => {
    expect(() => assertCanDeleteTool(admin, aliceTool)).not.toThrow();
    expect(() => assertCanViewAllLoans(admin)).not.toThrow();
    expect(() => assertCanSetTrustedLender(admin)).not.toThrow();
  });

  it("blocks regular users from admin-only capabilities with ConvexError", () => {
    expect(() => assertCanViewAllLoans(alice)).toThrow(ConvexError);
    expect(() => assertCanSetTrustedLender(alice)).toThrow(ConvexError);
    expect(() => assertCanSetTrustedLender(bob)).toThrow(AuthorizationError);
  });

  it("enforces owner/borrower rules on loan requests", () => {
    expect(() => assertCanRequestTool(alice, aliceTool)).toThrow(ConvexError);
    expect(() => assertCanRequestTool(bob, aliceTool)).not.toThrow();

    expect(() => assertCanDecideLoan(alice, aliceBobLoan)).not.toThrow();
    expect(() => assertCanDecideLoan(bob, aliceBobLoan)).toThrow(ConvexError);
    expect(() => assertCanDecideLoan(admin, aliceBobLoan)).toThrow(ConvexError);

    expect(() => assertCanCancelLoan(bob, aliceBobLoan)).not.toThrow();
    expect(() => assertCanCancelLoan(alice, aliceBobLoan)).toThrow(ConvexError);
  });

  it("resolves live role from Clerk JWT claims (role, publicMetadata, public_metadata, metadata) or ADMIN_CLERK_IDS", () => {
    const baseIdentity = {
      tokenIdentifier: "clerk|user_1",
      issuer: "https://example.clerk.accounts.dev",
      subject: "user_1",
    } as UserIdentity;

    expect(resolveRoleFromIdentity(baseIdentity, "")).toBe("user");
    expect(
      resolveRoleFromIdentity(
        { ...baseIdentity, role: "admin" } as unknown as UserIdentity,
        ""
      )
    ).toBe("admin");
    expect(
      resolveRoleFromIdentity(
        {
          ...baseIdentity,
          publicMetadata: { role: "admin" },
        } as unknown as UserIdentity,
        ""
      )
    ).toBe("admin");
    expect(
      resolveRoleFromIdentity(
        {
          ...baseIdentity,
          public_metadata: { role: "admin" },
        } as unknown as UserIdentity,
        ""
      )
    ).toBe("admin");
    expect(
      resolveRoleFromIdentity(
        {
          ...baseIdentity,
          metadata: { role: "admin" },
        } as unknown as UserIdentity,
        ""
      )
    ).toBe("admin");
    expect(resolveRoleFromIdentity(baseIdentity, "user_99,user_1")).toBe(
      "admin"
    );
  });

  it("immediately overrides stale DB admin role when live Clerk JWT revokes admin privileges", () => {
    const revokedIdentity = {
      tokenIdentifier: "clerk|former_admin",
      issuer: "https://example.clerk.accounts.dev",
      subject: "former_admin",
      role: "user",
    } as unknown as UserIdentity;

    const staleDbAdmin = {
      _id: "user_former_admin",
      role: "admin" as const,
    };

    expect(resolveRoleFromIdentity(revokedIdentity, "")).toBe("user");
    expect(parseAdminClerkIds(" user_a , user_b , ")).toEqual(
      new Set(["user_a", "user_b"])
    );

    const effectiveActor = applyLiveIdentityRole(
      staleDbAdmin,
      revokedIdentity,
      ""
    );
    expect(effectiveActor.role).toBe("user");
    expect(() => assertAdmin(effectiveActor)).toThrow(ConvexError);
  });
});
