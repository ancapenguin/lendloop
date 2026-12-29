"use client";

import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { clerkAppearance } from "@/components/clerk-appearance";
import { useRuntimeConfig } from "@/components/providers";
import { buttonSecondary } from "@/components/ui";

export default function SignUpPage() {
  const { isClerkConfigured } = useRuntimeConfig();

  if (!isClerkConfigured) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-5 py-16">
        <div className="w-full max-w-md">
          <BrandMark />
          <h1 className="mt-10 text-2xl font-medium tracking-[-0.01em] text-[#121317]">
            Sign-up is not set up
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#45474D]">
            Add the Clerk keys from README.md to .env.local, then restart the
            app.
          </p>
          <Link href="/" className={`mt-8 ${buttonSecondary}`}>
            Back
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 bg-white px-5 py-16">
      <BrandMark />
      <SignUp appearance={clerkAppearance} />
    </main>
  );
}
