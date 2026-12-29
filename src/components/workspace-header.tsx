"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import { Plus, Shield, Wrench } from "lucide-react";
import type { UserRole } from "@convex/lib/domain";
import { TrustedLenderBadge } from "./workspace-badges";

export type TabId =
  | "browse"
  | "my-listings"
  | "my-requests"
  | "incoming"
  | "admin";

export interface WorkspaceTabItem {
  id: TabId;
  label: string;
  count?: number;
}

export function WorkspaceHeader({
  role,
  isTrustedLender,
  tabs,
  activeTab,
  onSelectTab,
  onOpenCreate,
}: {
  role: UserRole;
  isTrustedLender: boolean;
  tabs: WorkspaceTabItem[];
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
}) {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-white">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-zinc-900">
                LendLoop
              </span>
              {role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-800">
                  <Shield className="h-3 w-3" />
                  Admin
                </span>
              )}
              {isTrustedLender && <TrustedLenderBadge />}
            </div>
            <p className="text-xs text-stone-500">
              Borrow what you need. Lend what you don&apos;t.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>List a Tool</span>
          </button>
          <UserButton />
        </div>
      </div>

      <nav className="mx-auto max-w-5xl px-6" aria-label="Workspace sections">
        <div className="flex gap-1 overflow-x-auto border-t border-stone-100 pt-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "border-zinc-900 text-zinc-900"
                    : "border-transparent text-stone-500 hover:text-zinc-900"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600 tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
