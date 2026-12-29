"use client";

import React, { createContext, useContext, useMemo } from "react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { runtimeEnv } from "@/lib/env";

interface RuntimeConfig {
  isClerkConfigured: boolean;
  isConvexConfigured: boolean;
  isFullyConfigured: boolean;
}

const RuntimeConfigContext = createContext<RuntimeConfig>({
  isClerkConfigured: false,
  isConvexConfigured: false,
  isFullyConfigured: false,
});

export function useRuntimeConfig(): RuntimeConfig {
  return useContext(RuntimeConfigContext);
}

function ConvexClientBridge({
  convexUrl,
  children,
}: {
  convexUrl: string;
  children: React.ReactNode;
}) {
  const client = useMemo(() => new ConvexReactClient(convexUrl), [convexUrl]);
  return (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

function ReadOnlyConvexBridge({
  convexUrl,
  children,
}: {
  convexUrl: string;
  children: React.ReactNode;
}) {
  const client = useMemo(() => new ConvexReactClient(convexUrl), [convexUrl]);
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const config = useMemo<RuntimeConfig>(
    () => ({
      isClerkConfigured: runtimeEnv.isClerkConfigured,
      isConvexConfigured: runtimeEnv.isConvexConfigured,
      isFullyConfigured:
        runtimeEnv.isClerkConfigured && runtimeEnv.isConvexConfigured,
    }),
    []
  );

  if (
    runtimeEnv.isClerkConfigured &&
    runtimeEnv.isConvexConfigured &&
    runtimeEnv.convexUrl
  ) {
    return (
      <RuntimeConfigContext.Provider value={config}>
        <ClerkProvider>
          <ConvexClientBridge convexUrl={runtimeEnv.convexUrl}>
            {children}
          </ConvexClientBridge>
        </ClerkProvider>
      </RuntimeConfigContext.Provider>
    );
  }

  if (runtimeEnv.isConvexConfigured && runtimeEnv.convexUrl) {
    return (
      <RuntimeConfigContext.Provider value={config}>
        <ReadOnlyConvexBridge convexUrl={runtimeEnv.convexUrl}>
          {children}
        </ReadOnlyConvexBridge>
      </RuntimeConfigContext.Provider>
    );
  }

  if (runtimeEnv.isClerkConfigured) {
    return (
      <RuntimeConfigContext.Provider value={config}>
        <ClerkProvider>{children}</ClerkProvider>
      </RuntimeConfigContext.Provider>
    );
  }

  return (
    <RuntimeConfigContext.Provider value={config}>
      {children}
    </RuntimeConfigContext.Provider>
  );
}
