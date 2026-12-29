"use client";

import React, { useState } from "react";
import { Award, Trash2 } from "lucide-react";
import type { LoanStatus, ToolAvailability } from "@convex/lib/domain";
import { formatAvailability, formatLoanStatus } from "@/lib/format";

export function ToolAvailabilityBadge({
  availability,
}: {
  availability: ToolAvailability;
}) {
  const styleMap: Record<ToolAvailability, string> = {
    available: "border-emerald-200 bg-emerald-50 text-emerald-800",
    loaned: "border-amber-200 bg-amber-50 text-amber-800",
    overdue: "border-rose-200 bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styleMap[availability]}`}
    >
      {formatAvailability(availability)}
    </span>
  );
}

export function LoanStatusBadge({
  status,
  isOverdue,
  daysOverdue,
}: {
  status: LoanStatus;
  isOverdue: boolean;
  daysOverdue: number;
}) {
  if (isOverdue) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
        Overdue ({daysOverdue}d)
      </span>
    );
  }

  const styleMap: Record<LoanStatus, string> = {
    pending: "border-amber-200 bg-amber-50 text-amber-800",
    approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
    declined: "border-stone-200 bg-stone-100 text-stone-600",
    returned: "border-sky-200 bg-sky-50 text-sky-800",
    cancelled: "border-stone-200 bg-stone-100 text-stone-500",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styleMap[status]}`}
    >
      {formatLoanStatus(status)}
    </span>
  );
}

export function TrustedLenderBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
      <Award className="h-3 w-3" />
      Trusted Lender
    </span>
  );
}

export function InlineConfirmDeleteButton({
  label = "Delete",
  confirmLabel = "Confirm delete",
  title,
  showIcon = true,
  onConfirm,
}: {
  label?: string;
  confirmLabel?: string;
  title?: string;
  showIcon?: boolean;
  onConfirm: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
              setConfirming(false);
            }
          }}
          className="rounded-md bg-rose-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-50"
        >
          {busy ? "Deleting..." : confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="rounded-md border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      title={title}
      onClick={() => setConfirming(true)}
      className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
    >
      {showIcon && <Trash2 className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}
