"use client";

import { SignedIn, SignedOut } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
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

export default function HomePage() {
  const { isFullyConfigured } = useRuntimeConfig();

  if (!isFullyConfigured) {
    return <PublicLanding />;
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
          <SessionConnecting />
        </Unauthenticated>
        <Authenticated>
          <AuthenticatedWorkspace />
        </Authenticated>
      </SignedIn>
    </>
  );
}
