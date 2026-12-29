"use client";

import React, { useEffect, useState } from "react";
import {
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  type ToolCategory,
  type ToolCondition,
} from "@convex/lib/domain";
import { formatCategory, formatCondition, getErrorMessage } from "@/lib/format";
import {
  CloseIcon,
  buttonPrimary,
  buttonSecondary,
  errorNotice,
  fieldInput,
  fieldLabel,
} from "./ui";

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
        aria-labelledby="tool-form-modal-title"
        className="w-full max-w-md rounded-lg bg-white shadow-[0_12px_40px_rgba(18,19,23,0.16)]"
      >
        <div className="flex items-center justify-between gap-4 px-6 pt-6">
          <h2
            id="tool-form-modal-title"
            className="text-xl font-medium text-[#121317]"
          >
            {mode === "create" ? "Add tool" : "Edit tool"}
          </h2>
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

          <div>
            <label htmlFor="tool-name" className={fieldLabel}>
              Name
            </label>
            <input
              id="tool-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cordless drill"
              className={fieldInput}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tool-category" className={fieldLabel}>
                Category
              </label>
              <select
                id="tool-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ToolCategory)}
                className={fieldInput}
              >
                {TOOL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatCategory(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tool-condition" className={fieldLabel}>
                Condition
              </label>
              <select
                id="tool-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ToolCondition)}
                className={fieldInput}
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
            <label htmlFor="tool-description" className={fieldLabel}>
              Description
            </label>
            <textarea
              id="tool-description"
              required
              rows={3}
              minLength={5}
              maxLength={280}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="What is included and how to pick it up."
              className={fieldInput}
            />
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
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
