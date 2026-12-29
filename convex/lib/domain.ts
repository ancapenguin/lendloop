import { ConvexError } from "convex/values";

export const TOOL_CATEGORIES = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const TOOL_CONDITIONS = ["like_new", "good", "fair"] as const;

export type ToolCondition = (typeof TOOL_CONDITIONS)[number];

export const LOAN_STATUSES = [
  "pending",
  "approved",
  "declined",
  "returned",
  "cancelled",
] as const;

export type LoanStatus = (typeof LOAN_STATUSES)[number];

export type UserRole = "admin" | "user";

export type ToolAvailability = "available" | "loaned" | "overdue";

export interface PublicToolListing {
  id: string;
  name: string;
  category: ToolCategory;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Strict data-minimization projection for unauthenticated callers.
 * ONLY `id`, `name`, and `category` are ever emitted on the public route.
 */
export function toPublicToolListing(tool: {
  _id: string;
  name: string;
  category: ToolCategory;
  ownerId?: unknown;
  ownerName?: unknown;
  ownerEmail?: unknown;
  shortDescription?: unknown;
  condition?: unknown;
}): PublicToolListing {
  return {
    id: String(tool._id),
    name: tool.name,
    category: tool.category,
  };
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!ISO_DATE_PATTERN.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function getTodayIsoDate(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Returns the minimum allowed start date (`UTC today - 1 day`) so users in
 * negative UTC offsets (down to UTC-12) can book starting on their local
 * "today" after UTC midnight, while genuine past dates (2+ days prior) are
 * rejected.
 */
export function getMinAllowedStartDate(nowMs = Date.now()): string {
  return getTodayIsoDate(nowMs - ONE_DAY_MS);
}

export function validateDateRange(
  startDate: string,
  endDate: string,
  options?: { minStartDate?: string }
): { valid: true } | { valid: false; error: string } {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    return { valid: false, error: "Dates must use valid YYYY-MM-DD format." };
  }
  if (endDate < startDate) {
    return {
      valid: false,
      error: "End date must be on or after the start date.",
    };
  }
  if (options?.minStartDate && startDate < options.minStartDate) {
    return {
      valid: false,
      error: "Start date cannot be in the past.",
    };
  }
  return { valid: true };
}

/**
 * Inclusive calendar-date range overlap check for YYYY-MM-DD strings.
 */
export function dateRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

/**
 * An approved loan holds physical possession of a tool from startDate onward
 * until explicitly marked returned — including when overdue (endDate < today).
 */
export function isLoanHoldingTool(
  loan: { status: LoanStatus; startDate: string; endDate: string },
  todayIso = getTodayIsoDate()
): boolean {
  return loan.status === "approved" && loan.startDate <= todayIso;
}

/**
 * Computes current availability for a tool from its loans:
 * - "overdue": an approved loan has passed endDate beyond `overdueCutoffIso`
 *   without being returned
 * - "loaned": an approved loan is active today (`startDate <= todayIso`)
 * - "available": no active or overdue approved loan currently holds the tool
 */
export function getToolAvailability(
  loans: ReadonlyArray<{
    status: LoanStatus;
    startDate: string;
    endDate: string;
  }>,
  todayIso = getTodayIsoDate(),
  overdueCutoffIso = todayIso
): ToolAvailability {
  let hasActiveLoan = false;
  for (const loan of loans) {
    if (loan.status !== "approved") {
      continue;
    }
    if (loan.endDate < overdueCutoffIso) {
      return "overdue";
    }
    if (loan.startDate <= todayIso) {
      hasActiveLoan = true;
    }
  }
  return hasActiveLoan ? "loaned" : "available";
}

/**
 * Effective occupied date range for an approved loan. If a loan is overdue and
 * still unreturned, the tool remains occupied at least through today.
 */
export function getEffectiveOccupiedRange(
  loan: { status: LoanStatus; startDate: string; endDate: string },
  todayIso = getTodayIsoDate(),
  overdueCutoffIso = todayIso
): { startDate: string; endDate: string } {
  if (loan.status === "approved" && loan.endDate < overdueCutoffIso) {
    return { startDate: loan.startDate, endDate: todayIso };
  }
  return { startDate: loan.startDate, endDate: loan.endDate };
}

/**
 * Finds the first approved loan whose effective occupied range conflicts with
 * the requested [startDate, endDate] range.
 */
export function findConflictingApprovedLoan<
  T extends { status: LoanStatus; startDate: string; endDate: string }
>(
  requestedStart: string,
  requestedEnd: string,
  approvedLoans: ReadonlyArray<T>,
  todayIso = getTodayIsoDate(),
  overdueCutoffIso = todayIso
): T | undefined {
  return approvedLoans.find((loan) => {
    if (loan.status !== "approved") return false;
    const occupied = getEffectiveOccupiedRange(
      loan,
      todayIso,
      overdueCutoffIso
    );
    return dateRangesOverlap(
      requestedStart,
      requestedEnd,
      occupied.startDate,
      occupied.endDate
    );
  });
}

const ALLOWED_LOAN_TRANSITIONS: Record<LoanStatus, readonly LoanStatus[]> = {
  pending: ["approved", "declined", "cancelled"],
  approved: ["returned"],
  declined: [],
  returned: [],
  cancelled: [],
};

export function canTransitionLoanStatus(
  from: LoanStatus,
  to: LoanStatus
): boolean {
  return ALLOWED_LOAN_TRANSITIONS[from].includes(to);
}

export function assertValidLoanTransition(
  from: LoanStatus,
  to: LoanStatus
): void {
  if (!canTransitionLoanStatus(from, to)) {
    throw new ConvexError({
      code: "INVALID_STATE_TRANSITION",
      message: `Invalid loan status transition from "${from}" to "${to}".`,
    });
  }
}

export function assertLoanCanBeApproved(
  loan: { status: LoanStatus; endDate: string },
  minActiveDateIso = getMinAllowedStartDate()
): void {
  assertValidLoanTransition(loan.status, "approved");
  if (loan.endDate < minActiveDateIso) {
    throw new ConvexError({
      code: "LOAN_EXPIRED",
      message:
        "Cannot approve a request whose end date has already passed.",
    });
  }
}

export function assertNoDuplicatePendingRequest(
  existingLoans: ReadonlyArray<{
    toolId: string;
    borrowerId: string;
    status: LoanStatus;
  }>,
  toolId: string,
  borrowerId: string
): void {
  const hasDuplicate = existingLoans.some(
    (loan) =>
      loan.status === "pending" &&
      loan.toolId === toolId &&
      loan.borrowerId === borrowerId
  );
  if (hasDuplicate) {
    throw new ConvexError({
      code: "DUPLICATE_REQUEST",
      message: "You already have a pending request for this tool.",
    });
  }
}

export function daysBetweenIsoDates(
  earlierIso: string,
  laterIso: string
): number {
  const a = Date.parse(`${earlierIso}T00:00:00.000Z`);
  const b = Date.parse(`${laterIso}T00:00:00.000Z`);
  return Math.floor((b - a) / (24 * 60 * 60 * 1000));
}

export function isLoanOverdue(
  loan: { status: LoanStatus; endDate: string },
  overdueCutoffIso = getMinAllowedStartDate()
): boolean {
  return loan.status === "approved" && loan.endDate < overdueCutoffIso;
}

export function getOverdueDays(
  loan: { status: LoanStatus; endDate: string },
  overdueCutoffIso = getMinAllowedStartDate()
): number {
  if (!isLoanOverdue(loan, overdueCutoffIso)) {
    return 0;
  }
  return daysBetweenIsoDates(loan.endDate, overdueCutoffIso);
}

export function buildOverdueReminderIdempotencyKey(
  loanId: string,
  todayIso: string
): string {
  return `overdue:${loanId}:${todayIso}`;
}

export function validateToolFields(input: {
  name: string;
  category: string;
  condition: string;
  shortDescription: string;
}): {
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
} {
  const name = input.name.trim();
  const shortDescription = input.shortDescription.trim();

  if (name.length < 2 || name.length > 80) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Tool name must be between 2 and 80 characters.",
    });
  }
  if (!TOOL_CATEGORIES.includes(input.category as ToolCategory)) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: `Unsupported category: ${input.category}`,
    });
  }
  if (!TOOL_CONDITIONS.includes(input.condition as ToolCondition)) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: `Unsupported condition: ${input.condition}`,
    });
  }
  if (shortDescription.length < 5 || shortDescription.length > 280) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Short description must be between 5 and 280 characters.",
    });
  }

  return {
    name,
    category: input.category as ToolCategory,
    condition: input.condition as ToolCondition,
    shortDescription,
  };
}
