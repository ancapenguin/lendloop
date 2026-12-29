"use client";

import { useEffect } from "react";
import { getErrorMessage } from "@/lib/format";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[LendLoop App Error]", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-6">
      <div className="w-full max-w-md rounded-[2px] border border-[#D8DEE6] border-t-2 border-t-[#B91C1C] bg-white p-6">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#B91C1C]">
          Application Error
        </p>
        <h1 className="mt-2 font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4E5B69]">
          {getErrorMessage(
            error,
            "An unexpected error occurred while rendering LendLoop."
          )}
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center rounded-[2px] bg-[#0F1419] px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814]"
          >
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
