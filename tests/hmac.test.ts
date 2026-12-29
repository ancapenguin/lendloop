import { describe, expect, it } from "vitest";
import {
  DEFAULT_REPLAY_WINDOW_MS,
  getSignedRequestPath,
  signWebhookRequest,
  timingSafeEqualStrings,
  verifyWebhookSignature,
} from "@convex/lib/hmac";

const TEST_SECRET = "test-only-hmac-secret-not-used-in-production-0123456789";

describe("HMAC-SHA256 webhook signing & verification", () => {
  it("accepts a validly signed POST request within the replay window", async () => {
    const now = 1_767_000_000_000;
    const body = JSON.stringify({ loanId: "loan_123", status: "delivered" });
    const path = "/api/n8n/reminder-status";

    const { signature, timestamp } = await signWebhookRequest(TEST_SECRET, {
      method: "POST",
      path,
      body,
      timestampMs: now,
    });

    const result = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "POST",
      path,
      body,
      nowMs: now + 30_000,
    });

    expect(result).toEqual({ valid: true });
  });

  it("binds url.search query parameters into the HMAC signature", async () => {
    const now = 1_767_000_000_000;
    const signedPath = getSignedRequestPath(
      "https://example.convex.site/api/n8n/overdue-loans?dryRun=true"
    );
    expect(signedPath).toBe("/api/n8n/overdue-loans?dryRun=true");

    const { signature, timestamp } = await signWebhookRequest(TEST_SECRET, {
      method: "GET",
      path: signedPath,
      body: "",
      timestampMs: now,
    });

    // Exact pathname + search verifies
    const valid = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "GET",
      path: "/api/n8n/overdue-loans?dryRun=true",
      body: "",
      nowMs: now,
    });
    expect(valid).toEqual({ valid: true });

    // Stripped or altered query string MUST fail verification
    const strippedQuery = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "GET",
      path: "/api/n8n/overdue-loans",
      body: "",
      nowMs: now,
    });
    expect(strippedQuery).toEqual({ valid: false, reason: "invalid_signature" });

    const tamperedQuery = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "GET",
      path: "/api/n8n/overdue-loans?dryRun=false",
      body: "",
      nowMs: now,
    });
    expect(tamperedQuery).toEqual({ valid: false, reason: "invalid_signature" });
  });

  it("rejects tampered payloads, paths, or signatures", async () => {
    const now = 1_767_000_000_000;
    const body = JSON.stringify({ loanId: "loan_123", status: "delivered" });
    const path = "/api/n8n/reminder-status";

    const { signature, timestamp } = await signWebhookRequest(TEST_SECRET, {
      method: "POST",
      path,
      body,
      timestampMs: now,
    });

    const tamperedBody = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "POST",
      path,
      body: JSON.stringify({ loanId: "loan_999", status: "delivered" }),
      nowMs: now,
    });
    expect(tamperedBody).toEqual({ valid: false, reason: "invalid_signature" });

    const wrongPath = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "POST",
      path: "/api/n8n/notification-status",
      body,
      nowMs: now,
    });
    expect(wrongPath).toEqual({ valid: false, reason: "invalid_signature" });

    const wrongSecret = await verifyWebhookSignature({
      secret: "different-secret",
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "POST",
      path,
      body,
      nowMs: now,
    });
    expect(wrongSecret).toEqual({ valid: false, reason: "invalid_signature" });
  });

  it("rejects non-integer, negative, scientific-notation, or malformed timestamps", async () => {
    const now = 1_767_000_000_000;
    const dummySig = "a".repeat(64);

    for (const badTs of [
      "1767000000000.5",
      "1.767e12",
      "-1767000000000",
      "0",
      "NaN",
      "Infinity",
      "1767000000000ms",
      "0x19b6c7a0000",
    ]) {
      const result = await verifyWebhookSignature({
        secret: TEST_SECRET,
        signatureHeader: dummySig,
        timestampHeader: badTs,
        method: "GET",
        path: "/api/n8n/overdue-loans",
        body: "",
        nowMs: now,
      });
      expect(result, `timestamp "${badTs}" should be rejected`).toEqual({
        valid: false,
        reason: "invalid_timestamp",
      });
    }
  });

  it("rejects replayed requests outside the 5-minute timestamp window", async () => {
    const signedAt = 1_767_000_000_000;
    const path = "/api/n8n/overdue-loans";

    const { signature, timestamp } = await signWebhookRequest(TEST_SECRET, {
      method: "GET",
      path,
      body: "",
      timestampMs: signedAt,
    });

    const expired = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "GET",
      path,
      body: "",
      nowMs: signedAt + DEFAULT_REPLAY_WINDOW_MS + 1,
    });
    expect(expired).toEqual({
      valid: false,
      reason: "timestamp_out_of_window",
    });

    const future = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: signature,
      timestampHeader: timestamp,
      method: "GET",
      path,
      body: "",
      nowMs: signedAt - DEFAULT_REPLAY_WINDOW_MS - 1,
    });
    expect(future).toEqual({
      valid: false,
      reason: "timestamp_out_of_window",
    });
  });

  it("rejects missing headers or missing server secret", async () => {
    const missingHeaders = await verifyWebhookSignature({
      secret: TEST_SECRET,
      signatureHeader: null,
      timestampHeader: null,
      method: "GET",
      path: "/api/n8n/overdue-loans",
      body: "",
    });
    expect(missingHeaders).toEqual({
      valid: false,
      reason: "missing_headers",
    });

    const missingSecret = await verifyWebhookSignature({
      secret: undefined,
      signatureHeader: "a".repeat(64),
      timestampHeader: String(Date.now()),
      method: "GET",
      path: "/api/n8n/overdue-loans",
      body: "",
    });
    expect(missingSecret).toEqual({ valid: false, reason: "missing_secret" });
  });

  it("compares strings in constant time", () => {
    expect(timingSafeEqualStrings("abcdef", "abcdef")).toBe(true);
    expect(timingSafeEqualStrings("abcdef", "abcdeg")).toBe(false);
    expect(timingSafeEqualStrings("abc", "abcd")).toBe(false);
  });
});
