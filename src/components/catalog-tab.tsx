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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-zinc-900">Community Tools</h1>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              selectedCategory === "all"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            All
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              {formatCategory(cat)}
            </button>
          ))}
        </div>
      </div>

      {tools === undefined ? (
        <p className="text-sm text-stone-500">Loading tools...</p>
      ) : tools.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
          No tools found in this category yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {tools.map((tool) => (
            <article
              key={tool._id}
              className="flex flex-col justify-between rounded-lg border border-stone-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">
                      {tool.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                      <span>{formatCategory(tool.category)}</span>
                      <span>·</span>
                      <span>{formatCondition(tool.condition)}</span>
                    </div>
                  </div>
                  <ToolAvailabilityBadge availability={tool.availability} />
                </div>

                <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                  {tool.shortDescription}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                  <span>
                    Lender:{" "}
                    <strong className="font-medium text-zinc-900">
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
                      className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      Request Borrow
                    </button>
                  )}
                  {currentUserRole === "admin" && !tool.isOwner && (
                    <InlineConfirmDeleteButton
                      label="Remove"
                      confirmLabel="Confirm delete (cancels active loans)"
                      title="Admin: remove listing"
                      showIcon={false}
                      onConfirm={() => onAdminRemoveTool(tool._id)}
                    />
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
