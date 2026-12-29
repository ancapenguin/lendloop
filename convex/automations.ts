import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
  getSignedRequestPath,
  signWebhookRequest,
} from "./lib/hmac";

const FETCH_TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [500, 1500];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Dispatches minimal loan-event payloads to the self-hosted n8n webhook
 * with HMAC-SHA256 request signing, timestamp replay protection, timeouts,
 * and bounded retries on 5xx/network failures.
 */
export const dispatchLoanNotification = internalAction({
  args: {
    eventId: v.string(),
    loanId: v.id("loans"),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned"),
      v.literal("cancelled")
    ),
    recipientRole: v.union(
      v.literal("lender"),
      v.literal("borrower"),
      v.literal("both")
    ),
    toolName: v.string(),
    toolCategory: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    borrowerDisplayName: v.string(),
    lenderDisplayName: v.string(),
    occurredAt: v.number(),
  },
  handler: async (ctx, args) => {
    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL?.trim();
    const secret = process.env.LENDLOOP_HMAC_SECRET?.trim();

    if (!webhookUrl || !secret) {
      await ctx.runMutation(internal.loans.recordNotificationStatusInternal, {
        loanId: args.loanId,
        idempotencyKey: `dispatch-unconfigured:${args.eventId}`,
        status: "failed",
        summary: "Webhook integration not configured",
      });
      return { ok: false, skipped: true };
    }

    let webhookPath: string;
    try {
      webhookPath = getSignedRequestPath(new URL(webhookUrl));
    } catch {
      await ctx.runMutation(internal.loans.recordNotificationStatusInternal, {
        loanId: args.loanId,
        idempotencyKey: `dispatch-invalid-url:${args.eventId}`,
        status: "failed",
        summary: "Webhook integration not configured (invalid webhook URL)",
      });
      return { ok: false, skipped: true };
    }

    // Minimal payload only — zero PII (no emails, phones, or Clerk IDs).
    const body = JSON.stringify({
      eventId: args.eventId,
      loanId: args.loanId,
      status: args.status,
      recipientRole: args.recipientRole,
      toolName: args.toolName,
      toolCategory: args.toolCategory,
      startDate: args.startDate,
      endDate: args.endDate,
      borrowerDisplayName: args.borrowerDisplayName,
      lenderDisplayName: args.lenderDisplayName,
      occurredAt: args.occurredAt,
    });

    const maxAttempts = RETRY_DELAYS_MS.length + 1;
    let lastStatus: number | undefined;
    let lastError = "Network error reaching n8n";

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const timestampMs = Date.now();
      const { signature, timestamp } = await signWebhookRequest(secret, {
        method: "POST",
        path: webhookPath,
        body,
        timestampMs,
      });

      try {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            [SIGNATURE_HEADER]: signature,
            [TIMESTAMP_HEADER]: timestamp,
          },
          body,
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });

        if (response.ok) {
          return { ok: true, status: response.status, attempts: attempt + 1 };
        }

        lastStatus = response.status;
        lastError = `n8n webhook returned HTTP ${response.status}`;

        // Do not retry 4xx client/auth errors
        if (response.status < 500) {
          break;
        }
      } catch (err) {
        lastStatus = undefined;
        lastError =
          err instanceof Error
            ? `Webhook delivery failed: ${err.message}`
            : "Webhook delivery failed: Network error reaching n8n";
      }

      if (attempt < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt]);
      }
    }

    await ctx.runMutation(internal.loans.recordNotificationStatusInternal, {
      loanId: args.loanId,
      idempotencyKey: `dispatch-fail:${args.eventId}`,
      status: "failed",
      summary: lastError.slice(0, 160),
    });

    return { ok: false, status: lastStatus, error: lastError };
  },
});
