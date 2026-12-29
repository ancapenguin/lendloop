"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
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
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-rose-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <h1 className="text-base font-semibold text-zinc-900">
            Something went wrong
          </h1>
        </div>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed">
          {getErrorMessage(
            error,
            "An unexpected error occurred while rendering LendLoop."
          )}
        </p>
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
