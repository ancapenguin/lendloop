import { ConvexError } from "convex/values";
import type { UserRole } from "./domain";

export interface RbacActor {
  _id: string;
  role: UserRole;
}

export interface OwnedToolRef {
  ownerId: string;
}

export interface LoanRef {
  ownerId: string;
  borrowerId: string;
}

export class AuthorizationError extends ConvexError<{
  code: "UNAUTHORIZED" | "FORBIDDEN";
  message: string;
}> {
  readonly code: "UNAUTHORIZED" | "FORBIDDEN";

  constructor(code: "UNAUTHORIZED" | "FORBIDDEN", message: string) {
    super({ code, message });
    this.name = "AuthorizationError";
    this.code = code;
  }
}

export function assertAdmin(actor: RbacActor): void {
  if (actor.role !== "admin") {
    throw new AuthorizationError(
      "FORBIDDEN",
      "Administrator privileges are required for this action."
    );
  }
}

export function assertCanEditTool(actor: RbacActor, tool: OwnedToolRef): void {
  if (tool.ownerId !== actor._id) {
    throw new AuthorizationError(
      "FORBIDDEN",
      "You can only edit listings that you own."
    );
  }
}

export function assertCanDeleteTool(
  actor: RbacActor,
  tool: OwnedToolRef
): void {
  if (actor.role === "admin" || tool.ownerId === actor._id) {
    return;
  }
  throw new AuthorizationError(
    "FORBIDDEN",
    "You can only remove your own listings unless you are an admin."
  );
}

export function assertCanRequestTool(
  actor: RbacActor,
  tool: OwnedToolRef
): void {
  if (tool.ownerId === actor._id) {
    throw new AuthorizationError(
      "FORBIDDEN",
      "You cannot request to borrow your own tool."
    );
  }
}

export function assertCanDecideLoan(actor: RbacActor, loan: LoanRef): void {
  if (loan.ownerId !== actor._id) {
    throw new AuthorizationError(
      "FORBIDDEN",
      "Only the tool owner can approve, decline, or mark this loan returned."
    );
  }
}

export function assertCanCancelLoan(actor: RbacActor, loan: LoanRef): void {
  if (loan.borrowerId !== actor._id) {
    throw new AuthorizationError(
      "FORBIDDEN",
      "Only the borrower can cancel their pending borrow request."
    );
  }
}

export function assertCanViewAllLoans(actor: RbacActor): void {
  assertAdmin(actor);
}

export function assertCanSetTrustedLender(actor: RbacActor): void {
  assertAdmin(actor);
}
