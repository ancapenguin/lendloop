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
    <section className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F1419]">
          Admin Ledger
        </h1>
        <p className="mt-1 text-sm text-[#4E5B69]">
          Manage Trusted Lender status, review all neighborhood loans, or remove
          listings from All Tools.
        </p>
      </div>

      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
            Members &amp; Trusted Lenders
          </h2>
          {users !== undefined && (
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090] tabular-nums">
              {String(users.length).padStart(2, "0")} members
            </span>
          )}
        </div>

        <div className="divide-y divide-[#D8DEE6] border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white">
          {users === undefined ? (
            <div className="px-5 py-8 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
              Loading members...
            </div>
          ) : users.length === 0 ? (
            <div className="px-5 py-8 text-sm text-[#4E5B69]">
              No members synced yet.
            </div>
          ) : (
            users.map((member) => {
              const isBusy = busyKey === `trusted:${member._id}`;

              return (
                <div
                  key={member._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-medium text-[#0F1419]">
                        {member.displayName}
                      </span>
                      <span className="rounded-[2px] border border-[#D8DEE6] bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#4E5B69]">
                        {member.role}
                      </span>
                      {member.isTrustedLender && <TrustedLenderBadge />}
                    </div>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[#728090] tabular-nums">
                      {member.listingCount} active listing
                      {member.listingCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void handleToggleTrusted(member)}
                    className={`rounded-[2px] border px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors disabled:opacity-50 ${
                      member.isTrustedLender
                        ? "border-[#D8DEE6] bg-white text-[#4E5B69] hover:border-[#0F1419] hover:text-[#0F1419]"
                        : "border-[#0F1419] bg-[#0F1419] text-white hover:border-[#D94814] hover:bg-[#D94814]"
                    }`}
                  >
                    {isBusy
                      ? "Updating..."
                      : member.isTrustedLender
                        ? "Remove trusted badge"
                        : "Mark trusted lender"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
            All Platform Loans
          </h2>
          {loans !== undefined && (
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090] tabular-nums">
              {String(loans.length).padStart(2, "0")} loans
            </span>
          )}
        </div>

        {loans === undefined ? (
          <p className="border-t-2 border-[#0F1419] py-8 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
            Loading all loans...
          </p>
        ) : loans.length === 0 ? (
          <div className="border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white px-5 py-10 text-sm text-[#4E5B69]">
            No loans recorded across the platform yet.
          </div>
        ) : (
          <div className="divide-y divide-[#D8DEE6] border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white">
            {loans.map((loan) => (
              <div key={loan._id} className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
                      {loan.toolName}
                    </span>
                    <LoanStatusBadge
                      status={loan.status}
                      isOverdue={loan.isOverdue}
                      daysOverdue={loan.daysOverdue}
                    />
                  </div>
                  <span className="font-mono text-xs text-[#0F1419] tabular-nums">
                    {loan.startDate} → {loan.endDate}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#4E5B69]">
                  Lender:{" "}
                  <strong className="font-medium text-[#0F1419]">
                    {loan.ownerDisplayName}
                  </strong>{" "}
                  <span className="mx-1.5 text-[#D8DEE6]">|</span>
                  Borrower:{" "}
                  <strong className="font-medium text-[#0F1419]">
                    {loan.borrowerDisplayName}
                  </strong>{" "}
                  <span className="mx-1.5 text-[#D8DEE6]">|</span>
                  Reminders:{" "}
                  <span className="font-mono text-[#0F1419] tabular-nums">
                    {loan.reminderCount}
                  </span>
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
