"use client";

import React, { useEffect, useState } from "react";
import { getErrorMessage, getLocalTodayIsoDate } from "@/lib/format";

export function BorrowRequestModal({
  toolName,
  bookedRanges,
  onClose,
  onSubmit,
}: {
  toolName: string;
  bookedRanges: Array<{ startDate: string; endDate: string }>;
  onClose: () => void;
  onSubmit: (range: { startDate: string; endDate: string }) => Promise<void>;
}) {
  const today = getLocalTodayIsoDate();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ startDate, endDate });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to submit borrow request."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1419]/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="borrow-modal-title"
        className="w-full max-w-md rounded-[2px] border border-[#0F1419] border-t-4 border-t-[#0F1419] bg-white"
      >
        <div className="flex items-start justify-between border-b border-[#D8DEE6] px-5 py-4">
          <div>
            <h2
              id="borrow-modal-title"
              className="font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]"
            >
              Request to borrow
            </h2>
            <p className="mt-0.5 font-mono text-xs text-[#4E5B69]">
              {toolName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] px-1.5 py-0.5 font-mono text-xs uppercase tracking-[0.06em] text-[#728090] transition-colors hover:bg-[#EEF1F5] hover:text-[#0F1419]"
            aria-label="Close modal"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          {error && (
            <div className="border-l-2 border-[#B91C1C] bg-[#F7F8FA] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          {bookedRanges.length > 0 && (
            <div className="border-l-2 border-[#B45309] bg-[#F7F8FA] px-3 py-2.5 text-xs text-[#0F1419]">
              <div className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#B45309]">
                Already booked dates
              </div>
              <ul className="space-y-0.5 font-mono text-xs text-[#4E5B69] tabular-nums">
                {bookedRanges.map((range, idx) => (
                  <li key={`${range.startDate}-${range.endDate}-${idx}`}>
                    {range.startDate} → {range.endDate}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="borrow-start"
                className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
              >
                Start date
              </label>
              <input
                id="borrow-start"
                type="date"
                required
                min={today}
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (endDate < next) setEndDate(next);
                }}
                className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 font-mono text-sm text-[#0F1419] focus:border-[#0F1419] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="borrow-end"
                className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
              >
                End date
              </label>
              <input
                id="borrow-end"
                type="date"
                required
                min={startDate || today}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 font-mono text-sm text-[#0F1419] focus:border-[#0F1419] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#D8DEE6] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[2px] border border-[#D8DEE6] bg-white px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#4E5B69] transition-colors hover:border-[#0F1419] hover:text-[#0F1419]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[2px] bg-[#0F1419] px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814] disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
