"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import type { UserRole } from "@convex/lib/domain";
import { BrandMark } from "./brand-mark";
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
    <header className="border-b border-[#D8DEE6] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <BrandMark />
          {role === "admin" && (
            <span className="inline-flex items-center rounded-[2px] bg-[#0F1419] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-white">
              Admin
            </span>
          )}
          {isTrustedLender && <TrustedLenderBadge />}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center rounded-[2px] bg-[#0F1419] px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814]"
          >
            List a tool
          </button>
          <UserButton />
        </div>
      </div>

      <nav
        className="border-t border-[#D8DEE6]"
        aria-label="Workspace sections"
      >
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-baseline gap-2 border-b-2 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "border-[#D94814] text-[#0F1419]"
                    : "border-transparent text-[#4E5B69] hover:text-[#0F1419]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? "text-[#D94814]" : "text-[#728090]"
                    }`}
                  >
                    {String(tab.count).padStart(2, "0")}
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
