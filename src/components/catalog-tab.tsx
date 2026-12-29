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
  InlineConfirmDeleteButton,
  ToolAvailabilityBadge,
  TrustedLenderBadge,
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F1419]">
            Community Tools
          </h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
            {tools === undefined
              ? "Loading directory..."
              : `${String(tools.length).padStart(2, "0")} items in view`}
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-5 border-b border-[#D8DEE6]"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={`-mb-px border-b-2 pb-2 font-mono text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
              selectedCategory === "all"
                ? "border-[#D94814] text-[#0F1419]"
                : "border-transparent text-[#728090] hover:text-[#0F1419]"
            }`}
          >
            All
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`-mb-px border-b-2 pb-2 font-mono text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
                selectedCategory === cat
                  ? "border-[#D94814] text-[#0F1419]"
                  : "border-transparent text-[#728090] hover:text-[#0F1419]"
              }`}
            >
              {formatCategory(cat)}
            </button>
          ))}
        </div>
      </div>

      {tools === undefined ? (
        <p className="border-t-2 border-[#0F1419] py-10 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
          Loading tools...
        </p>
      ) : tools.length === 0 ? (
        <div className="border-t-2 border-[#0F1419] border-b border-[#D8DEE6] bg-white px-6 py-12 text-sm text-[#4E5B69]">
          No tools found in this category yet.
        </div>
      ) : (
        <div className="grid gap-px border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-[#D8DEE6] sm:grid-cols-2">
          {tools.map((tool, index) => (
            <article
              key={tool._id}
              className="flex flex-col justify-between bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
                    <span className="tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>{formatCategory(tool.category)}</span>
                    <span aria-hidden="true">/</span>
                    <span>{formatCondition(tool.condition)}</span>
                  </div>
                  <ToolAvailabilityBadge availability={tool.availability} />
                </div>

                <h2 className="mt-3 font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]">
                  {tool.name}
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-[#4E5B69]">
                  {tool.shortDescription}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8DEE6] pt-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4E5B69]">
                  <span>
                    Lender:{" "}
                    <strong className="font-medium text-[#0F1419]">
                      {tool.isOwner ? "You" : tool.ownerDisplayName}
                    </strong>
                  </span>
                  {tool.ownerIsTrustedLender && <TrustedLenderBadge />}
                </div>

                <div className="flex flex-wrap items-center gap-2">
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
                      className="rounded-[2px] bg-[#0F1419] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814]"
                    >
                      Request borrow
                    </button>
                  )}
                  {currentUserRole === "admin" && !tool.isOwner && (
                    <InlineConfirmDeleteButton
                      label="Remove"
                      confirmLabel="Confirm delete (cancels active loans)"
                      title="Admin: remove listing"
                      onConfirm={() => onAdminRemoveTool(tool._id)}
                    />
                  )}
                </div>
              </div>
            </article>
          ))}
          {tools.length % 2 === 1 && (
            <div aria-hidden="true" className="hidden bg-[#F7F8FA] sm:block" />
          )}
        </div>
      )}
    </section>
  );
}
