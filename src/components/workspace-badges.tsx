"use client";

import React, { useState } from "react";
import type { LoanStatus, ToolAvailability } from "@convex/lib/domain";
import { formatAvailability, formatLoanStatus } from "@/lib/format";

export function ToolAvailabilityBadge({
  availability,
}: {
  availability: ToolAvailability;
}) {
  const styles: Record<ToolAvailability, { dot: string; text: string }> = {
    available: { dot: "bg-[#15803D]", text: "text-[#15803D]" },
    loaned: { dot: "bg-[#B45309]", text: "text-[#B45309]" },
    overdue: { dot: "bg-[#B91C1C]", text: "text-[#B91C1C]" },
  };

  const current = styles[availability];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${current.text}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 ${current.dot}`}
      />
      <span>{formatAvailability(availability)}</span>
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
      <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#B91C1C]">
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-[#B91C1C]" />
        <span>Overdue · {daysOverdue}d</span>
      </span>
    );
  }

  const styles: Record<LoanStatus, { dot: string; text: string }> = {
    pending: { dot: "bg-[#B45309]", text: "text-[#B45309]" },
    approved: { dot: "bg-[#15803D]", text: "text-[#15803D]" },
    declined: { dot: "bg-[#728090]", text: "text-[#728090]" },
    returned: { dot: "bg-[#0F1419]", text: "text-[#4E5B69]" },
    cancelled: { dot: "bg-[#728090]", text: "text-[#728090]" },
  };

  const current = styles[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${current.text}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 ${current.dot}`}
      />
      <span>{formatLoanStatus(status)}</span>
    </span>
  );
}

export function TrustedLenderBadge() {
  return (
    <span className="inline-flex items-center rounded-[2px] border border-[#D94814] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-[#D94814]">
      Trusted Lender
    </span>
  );
}

export function InlineConfirmDeleteButton({
  label = "Delete",
  confirmLabel = "Confirm delete",
  title,
  onConfirm,
}: {
  label?: string;
  confirmLabel?: string;
  title?: string;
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
          className="rounded-[2px] bg-[#B91C1C] px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#991B1B] disabled:opacity-50"
        >
          {busy ? "Deleting..." : confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="rounded-[2px] border border-[#D8DEE6] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#4E5B69] transition-colors hover:border-[#0F1419] hover:text-[#0F1419] disabled:opacity-50"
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
      className="inline-flex items-center rounded-[2px] border border-[#D8DEE6] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#B91C1C] transition-colors hover:border-[#B91C1C] hover:bg-[#FEF2F2]"
    >
      {label}
    </button>
  );
}
