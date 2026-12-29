"use client";

import { useEffect } from "react";
import { buttonPrimary } from "@/components/ui";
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
    <main className="flex min-h-screen items-center justify-center bg-white px-5 py-16">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-medium tracking-[-0.01em] text-[#121317]">
          Something went wrong
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#45474D]">
          {getErrorMessage(
            error,
            "An unexpected error occurred while rendering LendLoop."
          )}
        </p>
        <div className="mt-8">
          <button type="button" onClick={reset} className={buttonPrimary}>
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
