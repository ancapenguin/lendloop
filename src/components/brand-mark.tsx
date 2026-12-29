"use client";

import React from "react";

export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-[#D94814]" />
      <span className="font-display text-lg font-bold leading-none tracking-[-0.03em] text-[#0F1419]">
        LendLoop
      </span>
      <span
        aria-hidden="true"
        className="hidden h-3.5 w-px bg-[#D8DEE6] sm:inline-block"
      />
      <span className="hidden whitespace-nowrap font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em] text-[#728090] sm:inline-block">
        Tool Library
      </span>
    </div>
  );
}
