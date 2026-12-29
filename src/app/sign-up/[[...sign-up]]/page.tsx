"use client";

import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useRuntimeConfig } from "@/components/providers";

export default function SignUpPage() {
  const { isClerkConfigured } = useRuntimeConfig();

  if (!isClerkConfigured) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-lg border border-stone-200 bg-white p-6">
          <h1 className="text-base font-semibold text-zinc-900">
            Clerk not configured yet
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Set <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
            <code className="font-mono">CLERK_SECRET_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> to enable sign-up.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            Back to LendLoop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <SignUp />
    </main>
  );
}
