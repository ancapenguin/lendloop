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
  buttonSecondary,
  buttonSecondarySmall,
  emptyState,
  listFrame,
  loadingState,
  mutedText,
  pageTitle,
} from "./ui";
import {
  AvailabilityStatus,
  InlineConfirmDeleteButton,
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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={pageTitle}>My tools</h1>
          <p className={`mt-1 ${mutedText}`}>
            {listings === undefined
              ? "Loading..."
              : `${listings.length} ${listings.length === 1 ? "tool" : "tools"}`}
          </p>
        </div>

        <button type="button" onClick={onOpenCreate} className={buttonSecondary}>
          Add tool
        </button>
      </div>

      {listings === undefined ? (
        <p className={loadingState}>Loading...</p>
      ) : listings.length === 0 ? (
        <p className={emptyState}>You have not added any tools yet.</p>
      ) : (
        <ul className={listFrame}>
          {listings.map((tool) => (
            <li
              key={tool._id}
              className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 py-5"
            >
              <div className="min-w-0 max-w-2xl">
                <p className="text-base font-medium text-[#121317]">
                  {tool.name}
                </p>
                <p className="mt-0.5 text-sm text-[#45474D]">
                  {formatCategory(tool.category)} ·{" "}
                  {formatCondition(tool.condition)} ·{" "}
                  <AvailabilityStatus availability={tool.availability} />
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#45474D]">
                  {tool.shortDescription}
                </p>
                {tool.pendingRequestCount > 0 && (
                  <p className="mt-2 text-sm text-[#121317]">
                    {tool.pendingRequestCount}{" "}
                    {tool.pendingRequestCount > 1 ? "requests" : "request"}{" "}
                    waiting for your answer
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
                  className={buttonSecondarySmall}
                >
                  Edit
                </button>
                <InlineConfirmDeleteButton
                  label="Remove"
                  confirmLabel="Remove"
                  warning={
                    currentUserRole === "admin"
                      ? "Active loans will be cancelled."
                      : tool.pendingRequestCount > 0
                        ? "Pending requests will be cancelled."
                        : undefined
                  }
                  onConfirm={() => onDeleteTool(tool._id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
