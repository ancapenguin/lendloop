"use client";

import React, { useState } from "react";
import type { LoanStatus, ToolAvailability } from "@convex/lib/domain";
import { formatLoanStatus } from "@/lib/format";
import {
  buttonDangerOutlineSmall,
  buttonDangerSmall,
  buttonSecondarySmall,
} from "./ui";

const AVAILABILITY_TEXT: Record<
  ToolAvailability,
  { label: string; className: string }
> = {
  available: { label: "Available", className: "text-[#121317]" },
  loaned: { label: "Borrowed", className: "text-[#6B6E76]" },
  overdue: { label: "Overdue", className: "text-[#B42318]" },
};

export function AvailabilityStatus({
  availability,
}: {
  availability: ToolAvailability;
}) {
  const current = AVAILABILITY_TEXT[availability];
  return <span className={`text-sm ${current.className}`}>{current.label}</span>;
}

const LOAN_STATUS_COLOR: Record<LoanStatus, string> = {
  pending: "text-[#45474D]",
  approved: "text-[#121317]",
  declined: "text-[#6B6E76]",
  returned: "text-[#6B6E76]",
  cancelled: "text-[#6B6E76]",
};

export function LoanStatusText({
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
      <span className="text-sm text-[#B42318]">
        Overdue by {daysOverdue} {daysOverdue === 1 ? "day" : "days"}
      </span>
    );
  }

  return (
    <span className={`text-sm ${LOAN_STATUS_COLOR[status]}`}>
      {formatLoanStatus(status)}
    </span>
  );
}

export function TrustedLenderLabel() {
  return <span className="text-sm text-[#6B6E76]">Trusted lender</span>;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatIsoDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) {
    return isoDate;
  }
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

export function DateRange({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  return (
    <span className="tabular-nums">
      {formatIsoDate(startDate)} – {formatIsoDate(endDate)}
    </span>
  );
}

export function InlineConfirmDeleteButton({
  label = "Remove",
  confirmLabel = "Remove",
  warning,
  title,
  onConfirm,
}: {
  label?: string;
  confirmLabel?: string;
  warning?: string;
  title?: string;
  onConfirm: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {warning && (
          <span className="w-full text-right text-sm text-[#B42318] md:w-auto">
            {warning}
          </span>
        )}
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
          className={buttonDangerSmall}
        >
          {busy ? "Removing..." : confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className={buttonSecondarySmall}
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
      className={buttonDangerOutlineSmall}
    >
      {label}
    </button>
  );
}
