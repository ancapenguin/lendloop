"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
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
        aria-labelledby="tool-form-modal-title"
        className="w-full max-w-md rounded-lg border border-stone-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2
            id="tool-form-modal-title"
            className="text-base font-semibold text-zinc-900"
          >
            {mode === "create" ? "List a Tool" : "Edit Tool Listing"}
          </h2>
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

          <div>
            <label
              htmlFor="tool-name"
              className="block text-xs font-medium text-zinc-700 mb-1"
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
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-stone-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tool-category"
                className="block text-xs font-medium text-zinc-700 mb-1"
              >
                Category
              </label>
              <select
                id="tool-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ToolCategory)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
                className="block text-xs font-medium text-zinc-700 mb-1"
              >
                Condition
              </label>
              <select
                id="tool-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ToolCondition)}
                className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
              className="block text-xs font-medium text-zinc-700 mb-1"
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
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-stone-400 focus:border-zinc-900 focus:outline-none"
            />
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
              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Publish Listing"
                  : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
