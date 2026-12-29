export function isValidClerkPublishableKey(key: string | undefined): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed.startsWith("pk_test_") && !trimmed.startsWith("pk_live_")) {
    return false;
  }
  if (trimmed.includes("replace_with") || trimmed.length < 20) {
    return false;
  }
  return true;
}

export function isValidConvexUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.includes("your-deployment")) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const runtimeEnv = {
  clerkPublishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL,
  isClerkConfigured: isValidClerkPublishableKey(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ),
  isConvexConfigured: isValidConvexUrl(process.env.NEXT_PUBLIC_CONVEX_URL),
};
