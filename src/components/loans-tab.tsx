"use client";

import React, { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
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
      <h1 className="mb-5 text-lg font-semibold text-zinc-900">
        My Borrow Requests
      </h1>

      {requests === undefined ? (
        <p className="text-sm text-stone-500">Loading your requests...</p>
      ) : requests.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
          You haven&apos;t requested any tools yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((loan) => {
            const cancelKey = `cancel:${loan._id}`;
            const isCancelling = busyKey === cancelKey;

            return (
              <div
                key={loan._id}
                className="rounded-lg border border-stone-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-900">
                        {loan.toolName}
                      </h2>
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span className="font-mono">
                        {loan.startDate} → {loan.endDate}
                      </span>
                      <span>·</span>
                      <span>Lender: {loan.ownerDisplayName}</span>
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
                      className="rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 disabled:opacity-50"
                    >
                      {isCancelling ? "Cancelling..." : "Cancel Request"}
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
      <h1 className="mb-5 text-lg font-semibold text-zinc-900">
        Incoming Requests on Your Tools
      </h1>

      {requests === undefined ? (
        <p className="text-sm text-stone-500">Loading incoming requests...</p>
      ) : requests.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
          No borrow requests on your tools yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((loan) => {
            const approveKey = `approve:${loan._id}`;
            const declineKey = `decline:${loan._id}`;
            const returnKey = `return:${loan._id}`;
            const isAnyBusy = busyKey !== null;

            return (
              <div
                key={loan._id}
                className="rounded-lg border border-stone-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-900">
                        {loan.toolName}
                      </h2>
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span>
                        Borrower:{" "}
                        <strong className="font-medium text-zinc-800">
                          {loan.borrowerDisplayName}
                        </strong>
                      </span>
                      <span>·</span>
                      <span className="font-mono">
                        {loan.startDate} → {loan.endDate}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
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
                          className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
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
                          className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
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
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {busyKey === returnKey
                          ? "Updating..."
                          : "Mark Returned"}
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
