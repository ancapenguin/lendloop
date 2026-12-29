"use client";

import React, { useEffect, useState } from "react";
import { Calendar, X } from "lucide-react";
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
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
        className="w-full max-w-md rounded-lg border border-stone-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2
              id="borrow-modal-title"
              className="text-base font-semibold text-zinc-900"
            >
              Request to Borrow
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">{toolName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-zinc-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {bookedRanges.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 font-medium mb-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>Already booked dates</span>
              </div>
              <ul className="space-y-0.5 font-mono text-[11px]">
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
                className="block text-xs font-medium text-zinc-700 mb-1"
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
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="borrow-end"
                className="block text-xs font-medium text-zinc-700 mb-1"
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
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-stone-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
