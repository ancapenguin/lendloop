"use client";

import { SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { PublicToolListing } from "@convex/lib/domain";
import { formatCategory } from "@/lib/format";
import { BrandMark } from "./brand-mark";
import { useRuntimeConfig } from "./providers";
import {
  buttonPrimarySmall,
  container,
  pageTitle,
} from "./ui";

function formatToolCount(count: number): string {
  return `${count} ${count === 1 ? "tool" : "tools"}`;
}

function PublicToolDirectoryView({
  tools,
  state,
}: {
  tools: PublicToolListing[];
  state: "loading" | "ready" | "unconfigured";
}) {
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className={pageTitle}>Available tools</h1>
        {state === "ready" && (
          <span className="text-sm text-[#6B6E76] tabular-nums">
            {formatToolCount(tools.length)}
          </span>
        )}
      </div>

      {state === "loading" ? (
        <p className="border-y border-[#E5E7EB] py-10 text-[15px] text-[#6B6E76]">
          Loading...
        </p>
      ) : state === "unconfigured" ? (
        <p className="border-y border-[#E5E7EB] py-10 text-[15px] text-[#45474D]">
          The tool list is not connected yet.
        </p>
      ) : tools.length === 0 ? (
        <p className="border-y border-[#E5E7EB] py-10 text-[15px] text-[#45474D]">
          No tools listed yet.
        </p>
      ) : (
        <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
          {tools.map((tool) => (
            <li
              key={tool.id}
              className="flex items-baseline justify-between gap-6 py-4"
            >
              <span className="min-w-0 text-base text-[#121317]">
                {tool.name}
              </span>
              <span className="shrink-0 text-sm text-[#6B6E76]">
                {formatCategory(tool.category)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LivePublicToolDirectory() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return <PublicToolDirectoryView tools={[]} state="loading" />;
  }

  return <PublicToolDirectoryView tools={tools} state="ready" />;
}

function SignInButtonLink() {
  const { isClerkConfigured } = useRuntimeConfig();

  if (!isClerkConfigured) {
    return (
      <a href="#setup-notice" className={buttonPrimarySmall}>
        Sign in
      </a>
    );
  }

  return (
    <SignInButton mode="modal">
      <button type="button" className={buttonPrimarySmall}>
        Sign in
      </button>
    </SignInButton>
  );
}

export function PublicLanding() {
  const { isClerkConfigured, isConvexConfigured, isFullyConfigured } =
    useRuntimeConfig();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#121317]">
      {!isFullyConfigured && (
        <div
          id="setup-notice"
          className="border-b border-[#E5E7EB] bg-[#F7F7F8] text-sm text-[#45474D]"
        >
          <p className={`${container} py-2.5`}>
            {!isClerkConfigured && isConvexConfigured
              ? "Sign-in is off. Add the Clerk keys from README.md to .env.local."
              : isClerkConfigured && !isConvexConfigured
                ? "The tool list is off. Add the Convex URL from README.md to .env.local."
                : "Sign-in and the tool list are off. Add the keys from README.md to .env.local."}
          </p>
        </div>
      )}

      <header className="border-b border-[#E5E7EB]">
        <div className={`${container} flex h-16 items-center justify-between`}>
          <BrandMark />
          <nav className="flex items-center gap-6" aria-label="Main">
            <SignInButtonLink />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section
          id="tools"
          className={`${container} py-10 sm:py-12`}
          aria-label="Available tools"
        >
          {isConvexConfigured ? (
            <LivePublicToolDirectory />
          ) : (
            <PublicToolDirectoryView tools={[]} state="unconfigured" />
          )}
        </section>
      </main>
    </div>
  );
}
