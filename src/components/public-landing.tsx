"use client";

import { SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { ArrowRight, ShieldCheck, Wrench } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { PublicToolListing } from "@convex/lib/domain";
import { formatCategory } from "@/lib/format";
import { useRuntimeConfig } from "./providers";

function LivePublicToolRows() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return (
      <div className="px-5 py-8 text-sm text-stone-500">
        Loading available tools...
      </div>
    );
  }

  return <PublicToolTable tools={tools} />;
}

function PublicToolTable({ tools }: { tools: PublicToolListing[] }) {
  if (tools.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-sm text-stone-500">
        No available tools listed right now. Sign in to share the first one.
      </div>
    );
  }

  return (
    <div className="divide-y divide-stone-200">
      <div className="grid grid-cols-12 bg-stone-50 px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-stone-500">
        <div className="col-span-8">Tool Name</div>
        <div className="col-span-4 text-right">Category</div>
      </div>
      {tools.map((tool) => (
        <div
          key={tool.id}
          className="grid grid-cols-12 items-center px-5 py-3.5 text-sm"
        >
          <div className="col-span-8 font-medium text-zinc-900">{tool.name}</div>
          <div className="col-span-4 text-right">
            <span className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-stone-700">
              {formatCategory(tool.category)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function SignInCtaButton({ variant = "primary" }: { variant?: "primary" | "header" }) {
  const { isClerkConfigured } = useRuntimeConfig();

  const classes =
    variant === "primary"
      ? "inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
      : "inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-900 hover:bg-stone-50 transition-colors";

  if (!isClerkConfigured) {
    return (
      <a
        href="#setup-notice"
        className={
          variant === "primary"
            ? "inline-flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-950 hover:bg-amber-100 transition-colors"
            : "inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-950 hover:bg-amber-100 transition-colors"
        }
      >
        <span>Configure Clerk to sign in</span>
      </a>
    );
  }

  return (
    <SignInButton mode="modal">
      <button type="button" className={classes}>
        <span>Sign in to lend or borrow</span>
        {variant === "primary" && <ArrowRight className="h-4 w-4" />}
      </button>
    </SignInButton>
  );
}

export function PublicLanding() {
  const { isClerkConfigured, isConvexConfigured, isFullyConfigured } =
    useRuntimeConfig();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-white">
              <Wrench className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              LendLoop
            </span>
          </div>
          <SignInCtaButton variant="header" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
        {!isFullyConfigured && (
          <div
            id="setup-notice"
            className="mb-8 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
          >
            <p className="font-medium">
              {!isClerkConfigured && isConvexConfigured
                ? "Clerk authentication not configured (read-only mode)"
                : isClerkConfigured && !isConvexConfigured
                  ? "Convex backend URL not configured"
                  : "Local configuration required"}
            </p>
            <p className="mt-1 text-amber-900/90">
              {!isClerkConfigured && isConvexConfigured ? (
                <>
                  Public catalog queries are live, but sign-in is disabled until{" "}
                  <code className="font-mono">
                    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                  </code>{" "}
                  and <code className="font-mono">CLERK_SECRET_KEY</code> are
                  set in <code className="font-mono">.env.local</code> (see{" "}
                  <code className="font-mono">README.md</code>).
                </>
              ) : isClerkConfigured && !isConvexConfigured ? (
                <>
                  Set{" "}
                  <code className="font-mono">NEXT_PUBLIC_CONVEX_URL</code> in{" "}
                  <code className="font-mono">.env.local</code> (see{" "}
                  <code className="font-mono">README.md</code>) to load tools
                  and enable workspace queries.
                </>
              ) : (
                <>
                  Configure{" "}
                  <code className="font-mono">
                    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                  </code>
                  , <code className="font-mono">CLERK_SECRET_KEY</code>, and{" "}
                  <code className="font-mono">NEXT_PUBLIC_CONVEX_URL</code> in{" "}
                  <code className="font-mono">.env.local</code> (see{" "}
                  <code className="font-mono">README.md</code>) to enable live
                  authentication and database queries.
                </>
              )}
            </p>
          </div>
        )}

        <section className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            LendLoop
          </h1>
          <p className="mt-2 text-lg text-stone-600">
            Borrow what you need. Lend what you don&apos;t.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-stone-500">
            A neighborhood tool-sharing library. Browse available tools below, then sign in to inspect condition details, request dates, or list tools of your own.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <SignInCtaButton variant="primary" />
            <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Owner details are never exposed publicly.
            </span>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              Available Tools
            </h2>
            <span className="text-xs text-stone-500">
              Read-only public catalog
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
            {isConvexConfigured ? (
              <LivePublicToolRows />
            ) : (
              <div className="px-5 py-10 text-center text-sm text-stone-500">
                Connect your Convex deployment to load the live public tool catalog.
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4 text-xs text-stone-500">
          <span>LendLoop</span>
          <span>Data-minimized public view</span>
        </div>
      </footer>
    </div>
  );
}
