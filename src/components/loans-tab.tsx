"use client";

import React, { useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import type { LoanStatus } from "@convex/lib/domain";
import {
  AutomationActivityFeed,
  type AutomationEventItem,
} from "./automation-feed";
import { LoanStatusBadge, TrustedLenderBadge } from "./workspace-badges";

export interface HydratedLoanItem {
  _id: Id<"loans">;
  toolName: string;
  ownerDisplayName: string;
  ownerIsTrustedLender: boolean;
  borrowerDisplayName: string;
  startDate: string;
  endDate: string;
  status: LoanStatus;
  isOverdue: boolean;
  daysOverdue: number;
  reminderCount: number;
  automationEvents: AutomationEventItem[];
}

export function MyRequestsTab({
  requests,
  onCancelRequest,
}: {
  requests: HydratedLoanItem[] | undefined;
  onCancelRequest: (loanId: Id<"loans">) => Promise<void>;
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function runBusyAction(key: string, action: () => Promise<void>) {
    if (busyKey !== null) {
      return;
    }
    setBusyKey(key);
    try {
      await action();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F1419]">
          My Borrow Requests
        </h1>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
          {requests === undefined
            ? "Loading requests..."
            : `${String(requests.length).padStart(2, "0")} total records`}
        </p>
      </div>

      {requests === undefined ? (
        <p className="border-t-2 border-[#0F1419] py-10 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
          Loading your requests...
        </p>
      ) : requests.length === 0 ? (
        <div className="border-t-2 border-[#0F1419] border-b border-[#D8DEE6] bg-white px-6 py-12 text-sm text-[#4E5B69]">
          You haven&apos;t requested any tools yet.
        </div>
      ) : (
        <div className="divide-y divide-[#D8DEE6] border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white">
          {requests.map((loan) => {
            const cancelKey = `cancel:${loan._id}`;
            const isCancelling = busyKey === cancelKey;

            return (
              <div key={loan._id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
                        {loan.toolName}
                      </h2>
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-[#4E5B69]">
                      <span className="font-mono text-[#0F1419] tabular-nums">
                        {loan.startDate} → {loan.endDate}
                      </span>
                      <span aria-hidden="true" className="text-[#D8DEE6]">
                        |
                      </span>
                      <span>
                        Lender:{" "}
                        <strong className="font-medium text-[#0F1419]">
                          {loan.ownerDisplayName}
                        </strong>
                      </span>
                      {loan.ownerIsTrustedLender && <TrustedLenderBadge />}
                    </div>
                  </div>

                  {loan.status === "pending" && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void runBusyAction(cancelKey, () =>
                          onCancelRequest(loan._id)
                        )
                      }
                      className="rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#4E5B69] transition-colors hover:border-[#0F1419] hover:text-[#0F1419] disabled:opacity-50"
                    >
                      {isCancelling ? "Cancelling..." : "Cancel request"}
                    </button>
                  )}
                </div>

                <AutomationActivityFeed events={loan.automationEvents} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function IncomingRequestsTab({
  requests,
  onApprove,
  onDecline,
  onMarkReturned,
}: {
  requests: HydratedLoanItem[] | undefined;
  onApprove: (loanId: Id<"loans">) => Promise<void>;
  onDecline: (loanId: Id<"loans">) => Promise<void>;
  onMarkReturned: (loanId: Id<"loans">) => Promise<void>;
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function runBusyAction(key: string, action: () => Promise<void>) {
    if (busyKey !== null) {
      return;
    }
    setBusyKey(key);
    try {
      await action();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F1419]">
          Incoming Requests
        </h1>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
          {requests === undefined
            ? "Loading incoming requests..."
            : `${String(requests.length).padStart(2, "0")} requests on your tools`}
        </p>
      </div>

      {requests === undefined ? (
        <p className="border-t-2 border-[#0F1419] py-10 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
          Loading incoming requests...
        </p>
      ) : requests.length === 0 ? (
        <div className="border-t-2 border-[#0F1419] border-b border-[#D8DEE6] bg-white px-6 py-12 text-sm text-[#4E5B69]">
          No borrow requests on your tools yet.
        </div>
      ) : (
        <div className="divide-y divide-[#D8DEE6] border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white">
          {requests.map((loan) => {
            const approveKey = `approve:${loan._id}`;
            const declineKey = `decline:${loan._id}`;
            const returnKey = `return:${loan._id}`;
            const isAnyBusy = busyKey !== null;

            return (
              <div key={loan._id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
                        {loan.toolName}
                      </h2>
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-[#4E5B69]">
                      <span>
                        Borrower:{" "}
                        <strong className="font-medium text-[#0F1419]">
                          {loan.borrowerDisplayName}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-[#D8DEE6]">
                        |
                      </span>
                      <span className="font-mono text-[#0F1419] tabular-nums">
                        {loan.startDate} → {loan.endDate}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {loan.status === "pending" && (
                      <>
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() =>
                            void runBusyAction(approveKey, () =>
                              onApprove(loan._id)
                            )
                          }
                          className="rounded-[2px] bg-[#0F1419] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814] disabled:opacity-50"
                        >
                          {busyKey === approveKey ? "Approving..." : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() =>
                            void runBusyAction(declineKey, () =>
                              onDecline(loan._id)
                            )
                          }
                          className="rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#4E5B69] transition-colors hover:border-[#0F1419] hover:text-[#0F1419] disabled:opacity-50"
                        >
                          {busyKey === declineKey ? "Declining..." : "Decline"}
                        </button>
                      </>
                    )}
                    {loan.status === "approved" && (
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() =>
                          void runBusyAction(returnKey, () =>
                            onMarkReturned(loan._id)
                          )
                        }
                        className="rounded-[2px] border border-[#15803D] bg-white px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#15803D] transition-colors hover:bg-[#15803D] hover:text-white disabled:opacity-50"
                      >
                        {busyKey === returnKey
                          ? "Updating..."
                          : "Mark returned"}
                      </button>
                    )}
                  </div>
                </div>

                <AutomationActivityFeed events={loan.automationEvents} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
