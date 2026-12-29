"use client";

import React from "react";
import { Pencil, Plus } from "lucide-react";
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
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-zinc-900">My Listings</h1>
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-stone-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add tool
        </button>
      </div>

      {listings === undefined ? (
        <p className="text-sm text-stone-500">Loading your listings...</p>
      ) : listings.length === 0 ? (
        <div className="rounded-lg border border-stone-200 bg-white px-6 py-12 text-center text-sm text-stone-500">
          You haven&apos;t listed any tools yet.
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((tool) => (
            <div
              key={tool._id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-stone-200 bg-white p-5"
            >
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-zinc-900">
                    {tool.name}
                  </h2>
                  <ToolAvailabilityBadge availability={tool.availability} />
                  <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs text-stone-600">
                    {formatCategory(tool.category)}
                  </span>
                  <span className="text-xs text-stone-500">
                    {formatCondition(tool.condition)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-stone-600">
                  {tool.shortDescription}
                </p>
                {tool.pendingRequestCount > 0 && (
                  <p className="mt-2 text-xs font-medium text-amber-800">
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
                  className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <InlineConfirmDeleteButton
                  label="Delete"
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
