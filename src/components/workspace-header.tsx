"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import type { UserRole } from "@convex/lib/domain";
import { BrandMark } from "./brand-mark";
import { buttonPrimarySmall, container } from "./ui";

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
  const accountNote = [
    role === "admin" ? "Admin" : null,
    isTrustedLender ? "Trusted lender" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function renderTabs(heightClass: string) {
    return tabs.map((tab) => {
      const active = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onSelectTab(tab.id)}
          aria-current={active ? "page" : undefined}
          className={`-mb-px flex ${heightClass} shrink-0 items-center gap-1.5 border-b-2 text-[15px] whitespace-nowrap transition-colors ${
            active
              ? "border-[#121317] text-[#121317]"
              : "border-transparent text-[#45474D] hover:text-[#121317]"
          }`}
        >
          <span>{tab.label}</span>
          {tab.count !== undefined && (
            <span className="text-[#6B6E76] tabular-nums">{tab.count}</span>
          )}
        </button>
      );
    });
  }

  return (
    <header className="border-b border-[#E5E7EB] bg-white">
      <div className={`${container} flex h-16 items-center gap-10`}>
        <BrandMark />

        <nav
          className="hidden h-full flex-1 items-stretch gap-7 lg:flex"
          aria-label="Workspace sections"
        >
          {renderTabs("h-16")}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          {accountNote && (
            <span className="hidden text-sm text-[#6B6E76] md:inline">
              {accountNote}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenCreate}
            className={buttonPrimarySmall}
          >
            Add tool
          </button>
          <UserButton />
        </div>
      </div>

      <nav
        className="border-t border-[#E5E7EB] lg:hidden"
        aria-label="Workspace sections"
      >
        <div className={`${container} flex gap-6 overflow-x-auto`}>
          {renderTabs("h-12")}
        </div>
      </nav>
    </header>
  );
}
