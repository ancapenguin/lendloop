"use client";

import { SignOutButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
import { AlertTriangle, RotateCcw, Wrench } from "lucide-react";
import { useRuntimeConfig } from "@/components/providers";
import { PublicLanding } from "@/components/public-landing";
import { AuthenticatedWorkspace } from "@/components/workspace";

function SessionConnecting() {
  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
      Connecting your session...
    </div>
  );
}

function SessionStatusShell({
  title,
  description,
  hint,
}: {
  title: string;
  description: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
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
          <UserButton />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-6 py-12">
        <div className="w-full rounded-lg border border-amber-200 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700 border border-amber-200">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base font-semibold text-zinc-900">{title}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                {description}
              </p>
              {hint && (
                <p className="mt-2 text-xs leading-relaxed text-stone-500">
                  {hint}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-800 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retry</span>
                </button>
                <SignOutButton>
                  <button
                    type="button"
                    className="inline-flex items-center rounded-md border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-900 hover:bg-stone-50 transition-colors"
                  >
                    Sign out
                  </button>
                </SignOutButton>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function SessionAuthFallback() {
  return (
    <SessionStatusShell
      title="Convex authentication did not complete"
      description={
        <>
          Your Clerk session is active, but Convex could not verify the
          authentication token. Verify that the Clerk{" "}
          <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
            convex
          </code>{" "}
          JWT template and{" "}
          <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
            CLERK_JWT_ISSUER_DOMAIN
          </code>{" "}
          are configured and pushed to your Convex deployment.
        </>
      }
      hint={
        <>
          After updating environment variables on your Convex deployment, run{" "}
          <code className="font-mono">npx convex dev</code> or{" "}
          <code className="font-mono">npx convex deploy</code> and click Retry.
        </>
      }
    />
  );
}

function ConvexNotConfiguredSignedIn() {
  return (
    <SessionStatusShell
      title="Convex backend URL not configured"
      description={
        <>
          You are signed in with Clerk, but{" "}
          <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
            NEXT_PUBLIC_CONVEX_URL
          </code>{" "}
          is missing from{" "}
          <code className="font-mono text-xs bg-stone-100 px-1 py-0.5 rounded">
            .env.local
          </code>
          .
        </>
      }
      hint={
        <>
          Set <code className="font-mono">NEXT_PUBLIC_CONVEX_URL</code> (see{" "}
          <code className="font-mono">README.md</code>), restart the Next.js
          server, and click Retry to load the workspace.
        </>
      }
    />
  );
}

export default function HomePage() {
  const { isClerkConfigured, isConvexConfigured } = useRuntimeConfig();

  if (!isClerkConfigured) {
    return <PublicLanding />;
  }

  if (!isConvexConfigured) {
    return (
      <>
        <SignedOut>
          <PublicLanding />
        </SignedOut>
        <SignedIn>
          <ConvexNotConfiguredSignedIn />
        </SignedIn>
      </>
    );
  }

  return (
    <>
      <SignedOut>
        <PublicLanding />
      </SignedOut>
      <SignedIn>
        <AuthLoading>
          <SessionConnecting />
        </AuthLoading>
        <Unauthenticated>
          <SessionAuthFallback />
        </Unauthenticated>
        <Authenticated>
          <AuthenticatedWorkspace />
        </Authenticated>
      </SignedIn>
    </>
  );
}
