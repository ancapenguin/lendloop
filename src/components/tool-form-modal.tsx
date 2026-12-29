"use client";

import React, { useEffect, useState } from "react";
import {
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  type ToolCategory,
  type ToolCondition,
} from "@convex/lib/domain";
import { formatCategory, formatCondition, getErrorMessage } from "@/lib/format";

export interface ToolFormValues {
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
}

export function ToolFormModal({
  mode,
  initialValues,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialValues?: ToolFormValues;
  onClose: () => void;
  onSubmit: (values: ToolFormValues) => Promise<void>;
}) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [category, setCategory] = useState<ToolCategory>(
    initialValues?.category ?? "power tools"
  );
  const [condition, setCondition] = useState<ToolCondition>(
    initialValues?.condition ?? "good"
  );
  const [shortDescription, setShortDescription] = useState(
    initialValues?.shortDescription ?? ""
  );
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
      await onSubmit({ name, category, condition, shortDescription });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save tool listing."));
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
        aria-labelledby="tool-form-modal-title"
        className="w-full max-w-md rounded-[2px] border border-[#0F1419] border-t-4 border-t-[#0F1419] bg-white"
      >
        <div className="flex items-center justify-between border-b border-[#D8DEE6] px-5 py-4">
          <h2
            id="tool-form-modal-title"
            className="font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]"
          >
            {mode === "create" ? "List a tool" : "Edit tool listing"}
          </h2>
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

          <div>
            <label
              htmlFor="tool-name"
              className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
            >
              Tool name
            </label>
            <input
              id="tool-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. DeWalt 20V Cordless Drill"
              className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 text-sm text-[#0F1419] placeholder:text-[#728090] focus:border-[#0F1419] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tool-category"
                className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
              >
                Category
              </label>
              <select
                id="tool-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ToolCategory)}
                className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 text-sm text-[#0F1419] focus:border-[#0F1419] focus:outline-none"
              >
                {TOOL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatCategory(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tool-condition"
                className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
              >
                Condition
              </label>
              <select
                id="tool-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ToolCondition)}
                className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 text-sm text-[#0F1419] focus:border-[#0F1419] focus:outline-none"
              >
                {TOOL_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {formatCondition(cond)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="tool-description"
              className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4E5B69]"
            >
              Short description
            </label>
            <textarea
              id="tool-description"
              required
              rows={3}
              minLength={5}
              maxLength={280}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Include accessories, battery notes, or pickup details."
              className="w-full rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-2 text-sm text-[#0F1419] placeholder:text-[#728090] focus:border-[#0F1419] focus:outline-none"
            />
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
              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Publish listing"
                  : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
