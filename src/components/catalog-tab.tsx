"use client";

import React from "react";
import type { Id } from "@convex/_generated/dataModel";
import {
  TOOL_CATEGORIES,
  type ToolAvailability,
  type ToolCategory,
  type ToolCondition,
  type UserRole,
} from "@convex/lib/domain";
import { formatCategory, formatCondition } from "@/lib/format";
import {
  buttonPrimarySmall,
  emptyState,
  fieldInput,
  loadingState,
  mutedText,
  pageTitle,
} from "./ui";
import {
  AvailabilityStatus,
  InlineConfirmDeleteButton,
} from "./workspace-badges";

export interface CatalogToolItem {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
  availability: ToolAvailability;
  bookedRanges: Array<{ startDate: string; endDate: string }>;
  ownerDisplayName: string;
  ownerIsTrustedLender: boolean;
  isOwner: boolean;
}

const TABLE_COLUMNS =
  "md:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1.1fr)]";

export function CatalogTab({
  tools,
  selectedCategory,
  currentUserRole,
  onSelectCategory,
  onRequestBorrow,
  onAdminRemoveTool,
}: {
  tools: CatalogToolItem[] | undefined;
  selectedCategory: ToolCategory | "all";
  currentUserRole: UserRole;
  onSelectCategory: (category: ToolCategory | "all") => void;
  onRequestBorrow: (tool: {
    _id: Id<"tools">;
    name: string;
    bookedRanges: Array<{ startDate: string; endDate: string }>;
  }) => void;
  onAdminRemoveTool: (toolId: Id<"tools">) => Promise<void>;
}) {
  return (
    <section>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Available tools</h1>
          <p className={`mt-1 ${mutedText}`}>
            {tools === undefined
              ? "Loading..."
              : `${tools.length} ${tools.length === 1 ? "tool" : "tools"}`}
          </p>
        </div>

        <div className="w-full sm:w-52">
          <label htmlFor="category-filter" className="sr-only">
            Category
          </label>
          <select
            id="category-filter"
            value={selectedCategory}
            onChange={(e) =>
              onSelectCategory(e.target.value as ToolCategory | "all")
            }
            className={fieldInput}
          >
            <option value="all">All categories</option>
            {TOOL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {formatCategory(cat)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tools === undefined ? (
        <p className={loadingState}>Loading...</p>
      ) : tools.length === 0 ? (
        <p className={emptyState}>
          {selectedCategory === "all"
            ? "No tools listed yet."
            : "No tools in this category yet."}
        </p>
      ) : (
        <div>
          <div
            className={`hidden gap-x-6 border-b border-[#E5E7EB] pb-3 text-[13px] text-[#6B6E76] md:grid ${TABLE_COLUMNS}`}
          >
            <span>Tool</span>
            <span>Category</span>
            <span>Condition</span>
            <span>Lender</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>

          <ul className="divide-y divide-[#E5E7EB] border-b border-[#E5E7EB] max-md:border-t">
            {tools.map((tool) => {
              const lenderName = tool.isOwner ? "You" : tool.ownerDisplayName;
              return (
                <li
                  key={tool._id}
                  className={`grid grid-cols-1 gap-y-1 py-5 md:items-start md:gap-x-6 md:gap-y-0 ${TABLE_COLUMNS}`}
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[#121317]">
                      {tool.name}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-[#45474D]">
                      {tool.shortDescription}
                    </p>
                  </div>

                  <p className="text-sm text-[#45474D] md:hidden">
                    {formatCategory(tool.category)} ·{" "}
                    {formatCondition(tool.condition)} · {lenderName}
                    {tool.ownerIsTrustedLender ? " (trusted lender)" : ""} ·{" "}
                    <AvailabilityStatus availability={tool.availability} />
                  </p>

                  <span className="hidden text-sm text-[#45474D] md:block">
                    {formatCategory(tool.category)}
                  </span>
                  <span className="hidden text-sm text-[#45474D] md:block">
                    {formatCondition(tool.condition)}
                  </span>
                  <span className="hidden text-sm md:block">
                    <span className="block text-[#121317]">{lenderName}</span>
                    {tool.ownerIsTrustedLender && (
                      <span className="block text-[13px] text-[#6B6E76]">
                        Trusted lender
                      </span>
                    )}
                  </span>
                  <span className="hidden md:block">
                    <AvailabilityStatus availability={tool.availability} />
                  </span>

                  <div className="mt-3 flex flex-wrap items-center gap-2 md:mt-0 md:justify-end">
                    {!tool.isOwner && (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestBorrow({
                            _id: tool._id,
                            name: tool.name,
                            bookedRanges: tool.bookedRanges,
                          })
                        }
                        className={buttonPrimarySmall}
                      >
                        Borrow
                      </button>
                    )}
                    {currentUserRole === "admin" && !tool.isOwner && (
                      <InlineConfirmDeleteButton
                        label="Remove"
                        confirmLabel="Remove"
                        warning="Active loans will be cancelled."
                        title="Remove listing"
                        onConfirm={() => onAdminRemoveTool(tool._id)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
