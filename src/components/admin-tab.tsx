"use client";

import React, { useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import type { UserRole } from "@convex/lib/domain";
import { AutomationActivityFeed } from "./automation-feed";
import type { HydratedLoanItem } from "./loans-tab";
import { LoanStatusBadge, TrustedLenderBadge } from "./workspace-badges";

export interface AdminUserItem {
  _id: Id<"users">;
  displayName: string;
  role: UserRole;
  isTrustedLender: boolean;
  listingCount: number;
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
    <section className="space-y-8">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900">Admin Controls</h1>
        <p className="mt-1 text-xs text-stone-500">
          Manage Trusted Lender badges, oversee all platform loans, or remove
          listings from the All Tools view.
        </p>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">
          Members &amp; Trusted Lenders
        </h2>
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white divide-y divide-stone-200">
          {users === undefined ? (
            <div className="px-4 py-6 text-sm text-stone-500">
              Loading members...
            </div>
          ) : users.length === 0 ? (
            <div className="px-4 py-6 text-sm text-stone-500">
              No members synced yet.
            </div>
          ) : (
            users.map((member) => {
              const isBusy = busyKey === `trusted:${member._id}`;

              return (
                <div
                  key={member._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-900">
                        {member.displayName}
                      </span>
                      <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-mono text-stone-600">
                        {member.role}
                      </span>
                      {member.isTrustedLender && <TrustedLenderBadge />}
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {member.listingCount} active listing
                      {member.listingCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void handleToggleTrusted(member)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                      member.isTrustedLender
                        ? "border-stone-300 text-zinc-700 hover:bg-stone-50"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {isBusy
                      ? "Updating..."
                      : member.isTrustedLender
                        ? "Remove Trusted Badge"
                        : "Mark Trusted Lender"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">
          All Platform Loans
        </h2>
        {loans === undefined ? (
          <p className="text-sm text-stone-500">Loading all loans...</p>
        ) : loans.length === 0 ? (
          <div className="rounded-lg border border-stone-200 bg-white px-5 py-8 text-center text-sm text-stone-500">
            No loans recorded across the platform yet.
          </div>
        ) : (
          <div className="space-y-3">
            {loans.map((loan) => (
              <div
                key={loan._id}
                className="rounded-lg border border-stone-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900">
                      {loan.toolName}
                    </span>
                    <LoanStatusBadge
                      status={loan.status}
                      isOverdue={loan.isOverdue}
                      daysOverdue={loan.daysOverdue}
                    />
                  </div>
                  <span className="font-mono text-xs text-stone-500">
                    {loan.startDate} → {loan.endDate}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-600">
                  Lender: <strong>{loan.ownerDisplayName}</strong> · Borrower:{" "}
                  <strong>{loan.borrowerDisplayName}</strong> · Reminders sent:{" "}
                  {loan.reminderCount}
                </p>
                <AutomationActivityFeed events={loan.automationEvents} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
