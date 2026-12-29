"use client";

import React, { useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import type { UserRole } from "@convex/lib/domain";
import { AutomationActivityFeed } from "./automation-feed";
import type { HydratedLoanItem } from "./loans-tab";
import {
  buttonSecondarySmall,
  emptyState,
  listFrame,
  loadingState,
  mutedText,
  pageTitle,
  sectionTitle,
} from "./ui";
import { DateRange, LoanStatusText } from "./workspace-badges";

export interface AdminUserItem {
  _id: Id<"users">;
  displayName: string;
  role: UserRole;
  isTrustedLender: boolean;
  listingCount: number;
}

function formatRole(role: UserRole): string {
  return role === "admin" ? "Admin" : "Member";
}

export function AdminTab({
  users,
  loans,
  onToggleTrustedLender,
}: {
  users: AdminUserItem[] | undefined;
  loans: HydratedLoanItem[] | undefined;
  onToggleTrustedLender: (
    userId: Id<"users">,
    nextValue: boolean
  ) => Promise<void>;
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function handleToggleTrusted(member: AdminUserItem) {
    const key = `trusted:${member._id}`;
    if (busyKey !== null) {
      return;
    }
    setBusyKey(key);
    try {
      await onToggleTrustedLender(member._id, !member.isTrustedLender);
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section>
      <h1 className={pageTitle}>Admin</h1>

      <div className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className={sectionTitle}>Members</h2>
          {users !== undefined && (
            <span className={`${mutedText} tabular-nums`}>
              {users.length} {users.length === 1 ? "member" : "members"}
            </span>
          )}
        </div>

        {users === undefined ? (
          <p className={loadingState}>Loading...</p>
        ) : users.length === 0 ? (
          <p className={emptyState}>No members yet.</p>
        ) : (
          <ul className={listFrame}>
            {users.map((member) => {
              const isBusy = busyKey === `trusted:${member._id}`;

              return (
                <li
                  key={member._id}
                  className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[#121317]">
                      {member.displayName}
                    </p>
                    <p className="mt-0.5 text-sm text-[#45474D]">
                      {formatRole(member.role)} · {member.listingCount}{" "}
                      {member.listingCount === 1 ? "listing" : "listings"}
                      {member.isTrustedLender ? " · Trusted lender" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void handleToggleTrusted(member)}
                    className={buttonSecondarySmall}
                  >
                    {isBusy
                      ? "Saving..."
                      : member.isTrustedLender
                        ? "Remove trust"
                        : "Mark trusted"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-14">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className={sectionTitle}>Loans</h2>
          {loans !== undefined && (
            <span className={`${mutedText} tabular-nums`}>
              {loans.length} {loans.length === 1 ? "loan" : "loans"}
            </span>
          )}
        </div>

        {loans === undefined ? (
          <p className={loadingState}>Loading...</p>
        ) : loans.length === 0 ? (
          <p className={emptyState}>No loans yet.</p>
        ) : (
          <ul className={listFrame}>
            {loans.map((loan) => (
              <li key={loan._id} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-base font-medium text-[#121317]">
                      {loan.toolName}
                    </span>
                    <LoanStatusText
                      status={loan.status}
                      isOverdue={loan.isOverdue}
                      daysOverdue={loan.daysOverdue}
                    />
                  </div>
                  <span className="text-sm text-[#45474D]">
                    <DateRange
                      startDate={loan.startDate}
                      endDate={loan.endDate}
                    />
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-[#45474D]">
                  Lender: {loan.ownerDisplayName} · Borrower:{" "}
                  {loan.borrowerDisplayName} · Reminders:{" "}
                  <span className="tabular-nums">{loan.reminderCount}</span>
                </p>
                <AutomationActivityFeed events={loan.automationEvents} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
