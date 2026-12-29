"use client";

import React, { useState } from "react";
import type { Id } from "@convex/_generated/dataModel";
import type { LoanStatus } from "@convex/lib/domain";
import {
  AutomationActivityFeed,
  type AutomationEventItem,
} from "./automation-feed";
import {
  buttonPrimarySmall,
  buttonSecondarySmall,
  emptyState,
  listFrame,
  loadingState,
  mutedText,
  pageTitle,
} from "./ui";
import { DateRange, LoanStatusText } from "./workspace-badges";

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

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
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
      <div className="mb-8">
        <h1 className={pageTitle}>My loans</h1>
        <p className={`mt-1 ${mutedText}`}>
          {requests === undefined
            ? "Loading..."
            : countLabel(requests.length, "loan", "loans")}
        </p>
      </div>

      {requests === undefined ? (
        <p className={loadingState}>Loading...</p>
      ) : requests.length === 0 ? (
        <p className={emptyState}>You have not borrowed anything yet.</p>
      ) : (
        <ul className={listFrame}>
          {requests.map((loan) => {
            const cancelKey = `cancel:${loan._id}`;
            const isCancelling = busyKey === cancelKey;

            return (
              <li key={loan._id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="text-base font-medium text-[#121317]">
                        {loan.toolName}
                      </h2>
                      <LoanStatusText
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <p className="mt-0.5 text-sm text-[#45474D]">
                      <DateRange
                        startDate={loan.startDate}
                        endDate={loan.endDate}
                      />{" "}
                      · Lender: {loan.ownerDisplayName}
                      {loan.ownerIsTrustedLender ? " (trusted lender)" : ""}
                    </p>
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
                      className={buttonSecondarySmall}
                    >
                      {isCancelling ? "Cancelling..." : "Cancel"}
                    </button>
                  )}
                </div>

                <AutomationActivityFeed events={loan.automationEvents} />
              </li>
            );
          })}
        </ul>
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
      <div className="mb-8">
        <h1 className={pageTitle}>Requests</h1>
        <p className={`mt-1 ${mutedText}`}>
          {requests === undefined
            ? "Loading..."
            : countLabel(requests.length, "request", "requests")}
        </p>
      </div>

      {requests === undefined ? (
        <p className={loadingState}>Loading...</p>
      ) : requests.length === 0 ? (
        <p className={emptyState}>No requests yet.</p>
      ) : (
        <ul className={listFrame}>
          {requests.map((loan) => {
            const approveKey = `approve:${loan._id}`;
            const declineKey = `decline:${loan._id}`;
            const returnKey = `return:${loan._id}`;
            const isAnyBusy = busyKey !== null;

            return (
              <li key={loan._id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="text-base font-medium text-[#121317]">
                        {loan.toolName}
                      </h2>
                      <LoanStatusText
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <p className="mt-0.5 text-sm text-[#45474D]">
                      Borrower: {loan.borrowerDisplayName} ·{" "}
                      <DateRange
                        startDate={loan.startDate}
                        endDate={loan.endDate}
                      />
                    </p>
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
                          className={buttonPrimarySmall}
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
                          className={buttonSecondarySmall}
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
                        className={buttonSecondarySmall}
                      >
                        {busyKey === returnKey ? "Saving..." : "Mark returned"}
                      </button>
                    )}
                  </div>
                </div>

                <AutomationActivityFeed events={loan.automationEvents} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
