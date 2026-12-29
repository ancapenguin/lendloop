import { afterEach, describe, expect, it, vi } from "vitest";
import { ConvexError } from "convex/values";
import {
  assertLoanCanBeApproved,
  assertNoDuplicatePendingRequest,
  assertValidLoanTransition,
  dateRangesOverlap,
  findConflictingApprovedLoan,
  getEffectiveOccupiedRange,
  getMinAllowedStartDate,
  getOverdueDays,
  getTodayIsoDate,
  getToolAvailability,
  isLoanHoldingTool,
  isLoanOverdue,
  toPublicToolListing,
  validateDateRange,
  validateToolFields,
} from "@convex/lib/domain";

describe("Data minimization — public tool projection", () => {
  it("emits ONLY id, name, and category and strips all owner and internal fields", () => {
    const rawTool = {
      _id: "tool_01",
      name: "Makita Circular Saw",
      category: "power tools" as const,
      condition: "like_new" as const,
      shortDescription: "Includes 2 blades and dust bag. Pickup on Elm St.",
      ownerId: "user_secret_owner",
      ownerName: "Jane Doe",
      ownerEmail: "jane@example.com",
    };

    const projected = toPublicToolListing(rawTool);

    expect(projected).toEqual({
      id: "tool_01",
      name: "Makita Circular Saw",
      category: "power tools",
    });
    expect(Object.keys(projected).sort()).toEqual(["category", "id", "name"]);
    expect("ownerId" in projected).toBe(false);
    expect("ownerName" in projected).toBe(false);
    expect("ownerEmail" in projected).toBe(false);
    expect("shortDescription" in projected).toBe(false);
    expect("condition" in projected).toBe(false);
  });
});

describe("Loan state machine, date overlap, availability, and overdue detection", () => {
  it("enforces valid loan status transitions and throws ConvexError on invalid transitions", () => {
    expect(() => assertValidLoanTransition("pending", "approved")).not.toThrow();
    expect(() => assertValidLoanTransition("pending", "declined")).not.toThrow();
    expect(() =>
      assertValidLoanTransition("pending", "cancelled")
    ).not.toThrow();
    expect(() =>
      assertValidLoanTransition("approved", "returned")
    ).not.toThrow();

    for (const [from, to] of [
      ["pending", "returned"],
      ["approved", "cancelled"],
      ["declined", "approved"],
      ["returned", "approved"],
      ["cancelled", "approved"],
    ] as const) {
      let caught: unknown;
      try {
        assertValidLoanTransition(from, to);
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(ConvexError);
      expect((caught as ConvexError<{ code: string; message: string }>).data.code).toBe(
        "INVALID_STATE_TRANSITION"
      );
    }
  });

  it("throws ConvexError with structured payload on invalid tool fields", () => {
    let caught: unknown;
    try {
      validateToolFields({
        name: "A",
        category: "power tools",
        condition: "good",
        shortDescription: "Valid enough description",
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ConvexError);
    expect((caught as ConvexError<{ code: string; message: string }>).data).toMatchObject({
      code: "INVALID_ARGUMENT",
    });
  });

  it("validates date ranges and rejects inverted or past dates", () => {
    expect(
      validateDateRange("2026-12-30", "2027-01-02", {
        minStartDate: "2026-12-29",
      })
    ).toEqual({ valid: true });

    expect(
      validateDateRange("2026-12-31", "2026-12-30", {
        minStartDate: "2026-12-29",
      }).valid
    ).toBe(false);

    expect(
      validateDateRange("2026-12-20", "2026-12-25", {
        minStartDate: "2026-12-29",
      }).valid
    ).toBe(false);

    expect(validateDateRange("2026-02-30", "2026-03-01").valid).toBe(false);
  });

  it("detects overlapping date ranges inclusively", () => {
    expect(
      dateRangesOverlap("2026-12-10", "2026-12-15", "2026-12-14", "2026-12-18")
    ).toBe(true);
    expect(
      dateRangesOverlap("2026-12-10", "2026-12-15", "2026-12-15", "2026-12-18")
    ).toBe(true);
    expect(
      dateRangesOverlap("2026-12-10", "2026-12-20", "2026-12-12", "2026-12-14")
    ).toBe(true);
    expect(
      dateRangesOverlap("2026-12-10", "2026-12-15", "2026-12-16", "2026-12-20")
    ).toBe(false);
  });

  it("treats overdue unreturned approved loans as unavailable/overdue and blocks overlapping requests", () => {
    const today = "2026-12-29";
    const overdueLoan = {
      status: "approved" as const,
      startDate: "2026-12-20",
      endDate: "2026-12-25",
    };

    expect(isLoanOverdue(overdueLoan, today)).toBe(true);
    expect(isLoanHoldingTool(overdueLoan, today)).toBe(true);
    expect(getToolAvailability([overdueLoan], today)).toBe("overdue");
    expect(getEffectiveOccupiedRange(overdueLoan, today)).toEqual({
      startDate: "2026-12-20",
      endDate: today,
    });

    // Requesting starting today must conflict with the overdue unreturned loan
    expect(
      findConflictingApprovedLoan("2026-12-29", "2026-12-31", [overdueLoan], today)
    ).toEqual(overdueLoan);

    // Active (non-overdue) loan reports "loaned"
    const activeLoan = {
      status: "approved" as const,
      startDate: "2026-12-28",
      endDate: "2026-12-31",
    };
    expect(getToolAvailability([activeLoan], today)).toBe("loaned");

    // Future-only approved loan or returned loan reports "available" today
    const futureLoan = {
      status: "approved" as const,
      startDate: "2027-01-05",
      endDate: "2027-01-08",
    };
    const returnedLoan = {
      status: "returned" as const,
      startDate: "2026-12-10",
      endDate: "2026-12-15",
    };
    expect(getToolAvailability([futureLoan, returnedLoan], today)).toBe(
      "available"
    );
  });

  it("flags only approved loans strictly past endDate as overdue", () => {
    const today = "2026-12-29";

    expect(
      isLoanOverdue({ status: "approved", endDate: "2026-12-26" }, today)
    ).toBe(true);
    expect(
      getOverdueDays({ status: "approved", endDate: "2026-12-26" }, today)
    ).toBe(3);

    expect(
      isLoanOverdue({ status: "approved", endDate: "2026-12-29" }, today)
    ).toBe(false);
    expect(
      getOverdueDays({ status: "approved", endDate: "2026-12-29" }, today)
    ).toBe(0);

    expect(
      isLoanOverdue({ status: "returned", endDate: "2026-12-20" }, today)
    ).toBe(false);
    expect(
      isLoanOverdue({ status: "pending", endDate: "2026-12-20" }, today)
    ).toBe(false);
  });

  it("allows UTC-12 local 'today' same-day creation and immediate approval without false overdue, while rejecting/flagging 2+ day past loans", () => {
    // 2026-12-29T03:00:00Z is still 2026-12-28 19:00 PST (UTC-8) / 15:00 UTC-12
    const utcNowMs = Date.parse("2026-12-29T03:00:00.000Z");
    const todayUtc = getTodayIsoDate(utcNowMs);
    const minAllowedDate = getMinAllowedStartDate(utcNowMs);
    expect(todayUtc).toBe("2026-12-29");
    expect(minAllowedDate).toBe("2026-12-28");

    // 1. Local US evening user creating a same-day request (2026-12-28..2026-12-28) succeeds
    expect(
      validateDateRange("2026-12-28", "2026-12-28", {
        minStartDate: minAllowedDate,
      })
    ).toEqual({ valid: true });

    // 2. Lender immediately approving that same-day request succeeds (not blocked by UTC midnight)
    expect(() =>
      assertLoanCanBeApproved(
        { status: "pending", endDate: "2026-12-28" },
        minAllowedDate
      )
    ).not.toThrow();

    // 3. Once approved, the same-day loan is "loaned" and NOT falsely marked overdue
    const approvedSameDay = {
      status: "approved" as const,
      startDate: "2026-12-28",
      endDate: "2026-12-28",
    };
    expect(isLoanOverdue(approvedSameDay, minAllowedDate)).toBe(false);
    expect(getOverdueDays(approvedSameDay, minAllowedDate)).toBe(0);
    expect(
      getToolAvailability([approvedSameDay], todayUtc, minAllowedDate)
    ).toBe("loaned");

    // 4. Genuine past dates (2+ days behind UTC, e.g. 2026-12-27) are rejected on creation,
    //    blocked from approval with LOAN_EXPIRED, and flagged overdue if already approved
    const pastResult = validateDateRange("2026-12-27", "2026-12-30", {
      minStartDate: minAllowedDate,
    });
    expect(pastResult.valid).toBe(false);

    let expiredErr: unknown;
    try {
      assertLoanCanBeApproved(
        { status: "pending", endDate: "2026-12-27" },
        minAllowedDate
      );
    } catch (err) {
      expiredErr = err;
    }
    expect(expiredErr).toBeInstanceOf(ConvexError);
    expect(
      (expiredErr as ConvexError<{ code: string; message: string }>).data
    ).toMatchObject({
      code: "LOAN_EXPIRED",
    });

    const trulyOverdueLoan = {
      status: "approved" as const,
      startDate: "2026-12-26",
      endDate: "2026-12-27",
    };
    expect(isLoanOverdue(trulyOverdueLoan, minAllowedDate)).toBe(true);
    expect(getOverdueDays(trulyOverdueLoan, minAllowedDate)).toBe(1);
    expect(
      getToolAvailability([trulyOverdueLoan], todayUtc, minAllowedDate)
    ).toBe("overdue");
    expect(
      getEffectiveOccupiedRange(trulyOverdueLoan, todayUtc, minAllowedDate)
    ).toEqual({
      startDate: "2026-12-26",
      endDate: todayUtc,
    });
  });

  it("blocks approving expired pending requests with LOAN_EXPIRED while allowing active/future requests", () => {
    const today = "2026-12-29";

    expect(() =>
      assertLoanCanBeApproved(
        { status: "pending", endDate: "2026-12-29" },
        today
      )
    ).not.toThrow();
    expect(() =>
      assertLoanCanBeApproved(
        { status: "pending", endDate: "2027-01-03" },
        today
      )
    ).not.toThrow();

    let caught: unknown;
    try {
      assertLoanCanBeApproved(
        { status: "pending", endDate: "2026-12-28" },
        today
      );
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ConvexError);
    expect(
      (caught as ConvexError<{ code: string; message: string }>).data
    ).toMatchObject({
      code: "LOAN_EXPIRED",
    });
  });

  it("prevents duplicate pending borrow requests by the same borrower for the same tool", () => {
    const existingLoans = [
      { toolId: "tool_1", borrowerId: "user_bob", status: "pending" as const },
      {
        toolId: "tool_1",
        borrowerId: "user_carol",
        status: "declined" as const,
      },
      {
        toolId: "tool_2",
        borrowerId: "user_bob",
        status: "returned" as const,
      },
    ];

    // Different borrower on tool_1 is allowed (her previous request was declined)
    expect(() =>
      assertNoDuplicatePendingRequest(existingLoans, "tool_1", "user_carol")
    ).not.toThrow();

    // Same borrower on a different tool (tool_2, previously returned) is allowed
    expect(() =>
      assertNoDuplicatePendingRequest(existingLoans, "tool_2", "user_bob")
    ).not.toThrow();

    // Same borrower opening a second pending request on tool_1 throws DUPLICATE_REQUEST
    let caught: unknown;
    try {
      assertNoDuplicatePendingRequest(existingLoans, "tool_1", "user_bob");
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ConvexError);
    expect(
      (caught as ConvexError<{ code: string; message: string }>).data
    ).toMatchObject({
      code: "DUPLICATE_REQUEST",
    });
  });
});

describe("Convex auth.config.ts safe bootstrap", () => {
  const originalIssuer = process.env.CLERK_JWT_ISSUER_DOMAIN;

  afterEach(() => {
    if (originalIssuer === undefined) {
      delete process.env.CLERK_JWT_ISSUER_DOMAIN;
    } else {
      process.env.CLERK_JWT_ISSUER_DOMAIN = originalIssuer;
    }
    vi.resetModules();
  });

  it("returns empty providers array when CLERK_JWT_ISSUER_DOMAIN is unset or blank", async () => {
    delete process.env.CLERK_JWT_ISSUER_DOMAIN;
    vi.resetModules();
    const unsetConfig = (await import("@convex/auth.config")).default;
    expect(unsetConfig.providers).toEqual([]);

    process.env.CLERK_JWT_ISSUER_DOMAIN = "   ";
    vi.resetModules();
    const blankConfig = (await import("@convex/auth.config")).default;
    expect(blankConfig.providers).toEqual([]);
  });

  it("registers the Clerk convex provider when CLERK_JWT_ISSUER_DOMAIN is set", async () => {
    process.env.CLERK_JWT_ISSUER_DOMAIN =
      "  https://demo.clerk.accounts.dev  ";
    vi.resetModules();
    const configured = (await import("@convex/auth.config")).default;
    expect(configured.providers).toEqual([
      {
        domain: "https://demo.clerk.accounts.dev",
        applicationID: "convex",
      },
    ]);
  });
});
