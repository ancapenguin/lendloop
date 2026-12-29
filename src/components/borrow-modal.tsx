"use client";

import React, { useEffect, useState } from "react";
import { getErrorMessage, getLocalTodayIsoDate } from "@/lib/format";
import {
  CloseIcon,
  buttonPrimary,
  buttonSecondary,
  errorNotice,
  fieldInput,
  fieldLabel,
} from "./ui";
import { DateRange } from "./workspace-badges";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121317]/40 p-4"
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
        className="w-full max-w-md rounded-lg bg-white shadow-[0_12px_40px_rgba(18,19,23,0.16)]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="min-w-0">
            <h2
              id="borrow-modal-title"
              className="text-xl font-medium text-[#121317]"
            >
              Borrow
            </h2>
            <p className="mt-0.5 text-[15px] text-[#45474D]">{toolName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B6E76] transition-colors hover:bg-[#F3F4F6] hover:text-[#121317]"
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-6 pt-5">
          {error && <div className={errorNotice}>{error}</div>}

          {bookedRanges.length > 0 && (
            <div className="text-sm">
              <p className="text-[#121317]">Already booked</p>
              <ul className="mt-1 space-y-0.5 text-[#45474D]">
                {bookedRanges.map((range, idx) => (
                  <li key={`${range.startDate}-${range.endDate}-${idx}`}>
                    <DateRange
                      startDate={range.startDate}
                      endDate={range.endDate}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="borrow-start" className={fieldLabel}>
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
                className={fieldInput}
              />
            </div>

            <div>
              <label htmlFor="borrow-end" className={fieldLabel}>
                End date
              </label>
              <input
                id="borrow-end"
                type="date"
                required
                min={startDate || today}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={fieldInput}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={buttonSecondary}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={buttonPrimary}
            >
              {submitting ? "Sending..." : "Borrow"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
