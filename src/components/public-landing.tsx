"use client";

import { SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { PublicToolListing } from "@convex/lib/domain";
import { formatCategory } from "@/lib/format";
import { BrandMark } from "./brand-mark";
import { useRuntimeConfig } from "./providers";

function formatIndexCount(count: number): string {
  return `${String(count).padStart(2, "0")} listed`;
}

function PublicToolDirectoryView({
  tools,
  state,
}: {
  tools: PublicToolListing[];
  state: "loading" | "ready" | "unconfigured";
}) {
  const countLabel =
    state === "loading"
      ? "Loading..."
      : state === "unconfigured"
        ? "00 listed"
        : formatIndexCount(tools.length);

  return (
    <div className="border-t-2 border-[#0F1419]">
      <div className="flex items-baseline justify-between border-b border-[#0F1419] py-3.5">
        <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-[#0F1419]">
          Available right now
        </h2>
        <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#4E5B69] tabular-nums">
          {countLabel}
        </span>
      </div>

      <div className="grid grid-cols-12 border-b border-[#D8DEE6] py-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#728090]">
        <div className="col-span-2 sm:col-span-1">No.</div>
        <div className="col-span-6 sm:col-span-7">Tool</div>
        <div className="col-span-4 text-right">Category</div>
      </div>

      {state === "loading" ? (
        <div className="border-b border-[#D8DEE6] py-10 font-mono text-xs uppercase tracking-[0.06em] text-[#728090]">
          Checking shelf availability...
        </div>
      ) : state === "unconfigured" ? (
        <div className="border-b border-[#D8DEE6] py-10 text-sm text-[#4E5B69]">
          Connect your Convex deployment to load the live neighborhood shelf.
        </div>
      ) : tools.length === 0 ? (
        <div className="border-b border-[#D8DEE6] py-10 text-sm text-[#4E5B69]">
          No tools are on the shelf right now. Sign in to share the first one.
        </div>
      ) : (
        <ul className="divide-y divide-[#D8DEE6] border-b border-[#D8DEE6]">
          {tools.map((tool, index) => (
            <li
              key={tool.id}
              className="grid grid-cols-12 items-baseline py-3.5 text-sm transition-colors hover:bg-white/80"
            >
              <span className="col-span-2 font-mono text-xs text-[#728090] tabular-nums sm:col-span-1">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="col-span-6 pr-3 font-medium text-[#0F1419] sm:col-span-7">
                {tool.name}
              </span>
              <span className="col-span-4 text-right font-mono text-[11px] uppercase tracking-[0.08em] text-[#4E5B69]">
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

function SignInCtaButton({
  variant = "primary",
}: {
  variant?: "primary" | "header";
}) {
  const { isClerkConfigured } = useRuntimeConfig();

  const classes =
    variant === "primary"
      ? "inline-flex items-center justify-center whitespace-nowrap rounded-[2px] bg-[#0F1419] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#D94814]"
      : "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[2px] border border-[#0F1419] bg-white px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#0F1419] transition-colors hover:bg-[#0F1419] hover:text-white";

  if (!isClerkConfigured) {
    return (
      <a
        href="#setup-notice"
        className={
          variant === "primary"
            ? "inline-flex items-center justify-center whitespace-nowrap rounded-[2px] border border-[#0F1419] bg-[#EEF1F5] px-5 py-3 text-sm font-medium text-[#0F1419] transition-colors hover:bg-[#D8DEE6]"
            : "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[2px] border border-[#D8DEE6] bg-[#EEF1F5] px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#4E5B69] transition-colors hover:border-[#0F1419] hover:text-[#0F1419]"
        }
      >
        {variant === "primary"
          ? "Configure Clerk to sign in"
          : "Configure Clerk"}
      </a>
    );
  }

  return (
    <SignInButton mode="modal">
      <button type="button" className={classes}>
        {variant === "primary" ? "Sign in to lend or borrow" : "Sign in"}
      </button>
    </SignInButton>
  );
}

export function PublicLanding() {
  const { isClerkConfigured, isConvexConfigured, isFullyConfigured } =
    useRuntimeConfig();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#0F1419]">
      {!isFullyConfigured && (
        <div
          id="setup-notice"
          className="border-b border-[#D8DEE6] bg-[#EEF1F5] text-xs text-[#4E5B69]"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-3 gap-y-1 px-6 py-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#0F1419]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 bg-[#D94814]"
              />
              {!isClerkConfigured && isConvexConfigured
                ? "Clerk not configured (read-only)"
                : isClerkConfigured && !isConvexConfigured
                  ? "Convex URL not configured"
                  : "Local setup required"}
            </span>
            <span className="leading-relaxed">
              {!isClerkConfigured && isConvexConfigured ? (
                <>
                  Public shelf queries are live; set{" "}
                  <code className="font-mono text-[#0F1419]">
                    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                  </code>{" "}
                  and{" "}
                  <code className="font-mono text-[#0F1419]">
                    CLERK_SECRET_KEY
                  </code>{" "}
                  in <code className="font-mono text-[#0F1419]">.env.local</code>{" "}
                  (see <code className="font-mono text-[#0F1419]">README.md</code>)
                  to enable sign-in.
                </>
              ) : isClerkConfigured && !isConvexConfigured ? (
                <>
                  Set{" "}
                  <code className="font-mono text-[#0F1419]">
                    NEXT_PUBLIC_CONVEX_URL
                  </code>{" "}
                  in <code className="font-mono text-[#0F1419]">.env.local</code>{" "}
                  (see <code className="font-mono text-[#0F1419]">README.md</code>)
                  to load tools and enable workspace queries.
                </>
              ) : (
                <>
                  Set{" "}
                  <code className="font-mono text-[#0F1419]">
                    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                  </code>
                  ,{" "}
                  <code className="font-mono text-[#0F1419]">
                    CLERK_SECRET_KEY
                  </code>
                  , and{" "}
                  <code className="font-mono text-[#0F1419]">
                    NEXT_PUBLIC_CONVEX_URL
                  </code>{" "}
                  in <code className="font-mono text-[#0F1419]">.env.local</code>{" "}
                  (see <code className="font-mono text-[#0F1419]">README.md</code>).
                </>
              )}
            </span>
          </div>
        </div>
      )}

      <header className="border-b border-[#D8DEE6] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <BrandMark />
          <SignInCtaButton variant="header" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-14 lg:py-20">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-12">
          <section className="lg:col-span-5">
            <div
              aria-hidden="true"
              className="mb-6 h-[2px] w-8 bg-[#D94814]"
            />
            <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[#0F1419] sm:text-[2.75rem]">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-[#4E5B69]">
              A neighborhood shelf for drills, ladders, camp stoves, and garden
              gear. Browse what is free today, then sign in to reserve dates or
              share your own.
            </p>
            <div className="mt-8">
              <SignInCtaButton variant="primary" />
            </div>
          </section>

          <section className="lg:col-span-7" aria-label="Available tools">
            {isConvexConfigured ? (
              <LivePublicToolDirectory />
            ) : (
              <PublicToolDirectoryView tools={[]} state="unconfigured" />
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-[#D8DEE6] bg-[#F7F8FA]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 font-mono text-[11px] uppercase tracking-[0.08em] text-[#728090]">
          <span>LendLoop</span>
          <span>Neighborhood Tool Lending</span>
        </div>
      </footer>
    </div>
  );
}
