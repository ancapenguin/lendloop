export const SIGNATURE_HEADER = "x-lendloop-signature";
export const TIMESTAMP_HEADER = "x-lendloop-timestamp";
export const DEFAULT_REPLAY_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export interface SignatureInput {
  method: string;
  /** Must include pathname and query string (`url.pathname + url.search`). */
  path: string;
  body: string;
  timestampMs: number;
}

export interface VerificationResult {
  valid: boolean;
  reason?:
    | "missing_secret"
    | "missing_headers"
    | "invalid_timestamp"
    | "timestamp_out_of_window"
    | "invalid_signature";
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

/**
 * Extracts the canonical signed request target (`pathname + search`) from a URL.
 */
export function getSignedRequestPath(url: URL | string): string {
  const parsed = typeof url === "string" ? new URL(url) : url;
  return `${parsed.pathname}${parsed.search}`;
}

/**
 * Constant-time string comparison to avoid timing side-channels when checking
 * hex-encoded HMAC digests.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Canonical signing string binds timestamp, HTTP method, URL path + query
 * string, and raw body so a captured signature cannot be replayed across
 * endpoints or altered with query parameters.
 */
export function buildCanonicalSigningString(input: SignatureInput): string {
  const normalizedMethod = input.method.toUpperCase();
  return `${input.timestampMs}.${normalizedMethod}.${input.path}.${input.body}`;
}

export async function computeHmacSha256Hex(
  secret: string,
  message: string
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );
  return bytesToHex(new Uint8Array(signatureBuffer));
}

export async function signWebhookRequest(
  secret: string,
  input: SignatureInput
): Promise<{ signature: string; timestamp: string }> {
  if (!secret || secret.trim().length === 0) {
    throw new Error("HMAC secret is required to sign requests.");
  }
  if (
    !Number.isInteger(input.timestampMs) ||
    !Number.isSafeInteger(input.timestampMs) ||
    input.timestampMs <= 0
  ) {
    throw new Error("timestampMs must be a positive finite integer.");
  }
  const canonical = buildCanonicalSigningString(input);
  const signature = await computeHmacSha256Hex(secret, canonical);
  return {
    signature,
    timestamp: String(input.timestampMs),
  };
}

export async function verifyWebhookSignature(params: {
  secret: string | undefined;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  method: string;
  path: string;
  body: string;
  nowMs?: number;
  replayWindowMs?: number;
}): Promise<VerificationResult> {
  const {
    secret,
    signatureHeader,
    timestampHeader,
    method,
    path,
    body,
    nowMs = Date.now(),
    replayWindowMs = DEFAULT_REPLAY_WINDOW_MS,
  } = params;

  if (!secret || secret.trim().length === 0) {
    return { valid: false, reason: "missing_secret" };
  }

  if (!signatureHeader || !timestampHeader) {
    return { valid: false, reason: "missing_headers" };
  }

  const trimmedTs = timestampHeader.trim();
  const parsedTs = Number(trimmedTs);
  if (
    !/^\d+$/.test(trimmedTs) ||
    !Number.isInteger(parsedTs) ||
    !Number.isSafeInteger(parsedTs) ||
    parsedTs <= 0
  ) {
    return { valid: false, reason: "invalid_timestamp" };
  }

  if (Math.abs(nowMs - parsedTs) > replayWindowMs) {
    return { valid: false, reason: "timestamp_out_of_window" };
  }

  const normalizedIncoming = signatureHeader
    .trim()
    .toLowerCase()
    .replace(/^sha256=/, "");

  if (!/^[0-9a-f]{64}$/.test(normalizedIncoming)) {
    return { valid: false, reason: "invalid_signature" };
  }

  const canonical = buildCanonicalSigningString({
    method,
    path,
    body,
    timestampMs: parsedTs,
  });
  const expected = await computeHmacSha256Hex(secret, canonical);

  if (!timingSafeEqualStrings(expected, normalizedIncoming)) {
    return { valid: false, reason: "invalid_signature" };
  }

  return { valid: true };
}
