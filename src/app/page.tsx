"use client";

import { SignOutButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
import { BrandMark } from "@/components/brand-mark";
import { useRuntimeConfig } from "@/components/providers";
import { PublicLanding } from "@/components/public-landing";
import { AuthenticatedWorkspace } from "@/components/workspace";

function SessionConnecting() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] font-mono text-xs uppercase tracking-[0.08em] text-[#728090]">
      Connecting your session...
    </div>
  );
}

function SessionStatusShell({
  code,
  title,
  description,
  hint,
}: {
  code: string;
  title: string;
  description: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#0F1419]">
      <header className="border-b border-[#D8DEE6] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <BrandMark />
          <UserButton />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-6 py-12">
        <div className="w-full rounded-[2px] border border-[#D8DEE6] border-t-2 border-t-[#D94814] bg-white p-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#D94814]">
            {code}
          </p>
          <h1 className="mt-2 font-display text-lg font-semibold tracking-[-0.015em] text-[#0F1419]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4E5B69]">
            {description}
          </p>
          {hint && (
            <p className="mt-3 border-t border-[#D8DEE6] pt-3 text-xs leading-relaxed text-[#728090]">
              {hint}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center rounded-[2px] bg-[#0F1419] px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#D94814]"
            >
              Retry
            </button>
            <SignOutButton>
              <button
                type="button"
                className="inline-flex items-center rounded-[2px] border border-[#D8DEE6] bg-white px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#0F1419] transition-colors hover:border-[#0F1419]"
              >
                Sign out
              </button>
            </SignOutButton>
          </div>
        </div>
      </main>
    </div>
  );
}

function SessionAuthFallback() {
  return (
    <SessionStatusShell
      code="Session Notice"
      title="Convex authentication did not complete"
      description={
        <>
          Your Clerk session is active, but Convex could not verify the
          authentication token. Verify that the Clerk{" "}
          <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
            convex
          </code>{" "}
          JWT template and{" "}
          <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
            CLERK_JWT_ISSUER_DOMAIN
          </code>{" "}
          are configured and pushed to your Convex deployment.
        </>
      }
      hint={
        <>
          After updating environment variables on your Convex deployment, run{" "}
          <code className="font-mono text-[#0F1419]">npx convex dev</code> or{" "}
          <code className="font-mono text-[#0F1419]">npx convex deploy</code>{" "}
          and click Retry.
        </>
      }
    />
  );
}

function ConvexNotConfiguredSignedIn() {
  return (
    <SessionStatusShell
      code="Configuration Notice"
      title="Convex backend URL not configured"
      description={
        <>
          You are signed in with Clerk, but{" "}
          <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
            NEXT_PUBLIC_CONVEX_URL
          </code>{" "}
          is missing from{" "}
          <code className="bg-[#EEF1F5] px-1 py-0.5 font-mono text-xs text-[#0F1419]">
            .env.local
          </code>
          .
        </>
      }
      hint={
        <>
          Set{" "}
          <code className="font-mono text-[#0F1419]">
            NEXT_PUBLIC_CONVEX_URL
          </code>{" "}
          (see <code className="font-mono text-[#0F1419]">README.md</code>),
          restart the Next.js server, and click Retry to load the workspace.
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
