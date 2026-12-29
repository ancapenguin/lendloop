"use client";

import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { useRuntimeConfig } from "@/components/providers";

export default function SignUpPage() {
  const { isClerkConfigured } = useRuntimeConfig();

  if (!isClerkConfigured) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] p-6">
        <div className="w-full max-w-md rounded-[2px] border border-[#D8DEE6] border-t-2 border-t-[#0F1419] bg-white p-6">
          <BrandMark />
          <h1 className="mt-5 font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]">
            Clerk not configured yet
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4E5B69]">
            Set{" "}
            <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
            </code>{" "}
            and{" "}
            <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
              CLERK_SECRET_KEY
            </code>{" "}
            in{" "}
            <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
              .env.local
            </code>{" "}
            to enable sign-up.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-[2px] bg-[#0F1419] px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814]"
          >
            Back to LendLoop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#F7F8FA] p-6">
      <BrandMark />
      <SignUp />
    </main>
  );
}
