"use client";

import React from "react";
import type { Id } from "@convex/_generated/dataModel";
import type {
  ToolAvailability,
  ToolCategory,
  ToolCondition,
  UserRole,
} from "@convex/lib/domain";
import { formatCategory, formatCondition } from "@/lib/format";
import {
  InlineConfirmDeleteButton,
  ToolAvailabilityBadge,
} from "./workspace-badges";

export interface MyListingItem {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
  availability: ToolAvailability;
  pendingRequestCount: number;
}

export function MyListingsTab({
  listings,
  currentUserRole,
  onOpenCreate,
  onEditTool,
  onDeleteTool,
}: {
  listings: MyListingItem[] | undefined;
  currentUserRole: UserRole;
  onOpenCreate: () => void;
  onEditTool: (tool: {
    _id: Id<"tools">;
    name: string;
    category: ToolCategory;
    condition: ToolCondition;
    shortDescription: string;
  }) => void;
  onDeleteTool: (toolId: Id<"tools">) => Promise<void>;
}) {
  return (
    <section>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0F1419]">
            My Listings
          </h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
            {listings === undefined
              ? "Loading your shelf..."
              : `${String(listings.length).padStart(2, "0")} tools shared`}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreate}
          className="rounded-[2px] border border-[#0F1419] bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#0F1419] transition-colors hover:bg-[#0F1419] hover:text-white"
        >
          Add tool
        </button>
      </div>

      {listings === undefined ? (
        <p className="border-t-2 border-[#0F1419] py-10 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
          Loading your listings...
        </p>
      ) : listings.length === 0 ? (
        <div className="border-t-2 border-[#0F1419] border-b border-[#D8DEE6] bg-white px-6 py-12 text-sm text-[#4E5B69]">
          You haven&apos;t listed any tools yet.
        </div>
      ) : (
        <div className="divide-y divide-[#D8DEE6] border-x border-b border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white">
          {listings.map((tool, index) => (
            <div
              key={tool._id}
              className="flex flex-wrap items-start justify-between gap-4 p-5"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs text-[#728090] tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
                    {tool.name}
                  </h2>
                  <ToolAvailabilityBadge availability={tool.availability} />
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
                  <span>{formatCategory(tool.category)}</span>
                  <span aria-hidden="true">/</span>
                  <span>{formatCondition(tool.condition)}</span>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-[#4E5B69]">
                  {tool.shortDescription}
                </p>

                {tool.pendingRequestCount > 0 && (
                  <p className="mt-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#B45309]">
                    {tool.pendingRequestCount} pending request
                    {tool.pendingRequestCount > 1 ? "s" : ""} awaiting review
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onEditTool({
                      _id: tool._id,
                      name: tool.name,
                      category: tool.category,
                      condition: tool.condition,
                      shortDescription: tool.shortDescription,
                    })
                  }
                  className="rounded-[2px] border border-[#D8DEE6] bg-white px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#0F1419] transition-colors hover:border-[#0F1419]"
                >
                  Edit
                </button>
                <InlineConfirmDeleteButton
                  label="Remove"
                  confirmLabel={
                    currentUserRole === "admin"
                      ? "Confirm delete (cancels active loans)"
                      : tool.pendingRequestCount > 0
                        ? "Confirm delete (cancels pending requests)"
                        : "Confirm delete"
                  }
                  onConfirm={() => onDeleteTool(tool._id)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
