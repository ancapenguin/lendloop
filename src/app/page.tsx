"use client";

import { SignOutButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
import { BrandMark } from "@/components/brand-mark";
import { useRuntimeConfig } from "@/components/providers";
import { PublicLanding } from "@/components/public-landing";
import {
  buttonPrimary,
  buttonSecondary,
  container,
} from "@/components/ui";
import { AuthenticatedWorkspace } from "@/components/workspace";

function SessionConnecting() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-[15px] text-[#6B6E76]">
      Signing you in...
    </div>
  );
}

function SessionStatusShell({
  title,
  description,
}: {
  title: string;
  description: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#121317]">
      <header className="border-b border-[#E5E7EB]">
        <div className={`${container} flex h-16 items-center justify-between`}>
          <BrandMark />
          <UserButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-5 py-24 sm:px-8">
        <h1 className="text-2xl font-medium tracking-[-0.01em]">{title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#45474D]">
          {description}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={buttonPrimary}
          >
            Retry
          </button>
          <SignOutButton>
            <button type="button" className={buttonSecondary}>
              Sign out
            </button>
          </SignOutButton>
        </div>
      </main>
    </div>
  );
}

function SessionAuthFallback() {
  return (
    <SessionStatusShell
      title="Session not confirmed"
      description="You are signed in, but the app could not confirm your session. Check the Clerk and Convex setup in README.md, then retry."
    />
  );
}

function ConvexNotConfiguredSignedIn() {
  return (
    <SessionStatusShell
      title="App not connected"
      description="You are signed in, but the tool list is not connected yet. Add the Convex URL from README.md to .env.local, restart the app, then retry."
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
