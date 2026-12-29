import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
  getSignedRequestPath,
  verifyWebhookSignature,
} from "./lib/hmac";

const http = httpRouter();

const ALLOWED_WRITEBACK_STATUSES = new Set(["delivered", "failed"] as const);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}

async function authorizeN8nRequest(
  request: Request,
  rawBody: string
): Promise<{ ok: true } | { ok: false; response: Response }> {
  const url = new URL(request.url);
  const verification = await verifyWebhookSignature({
    secret: process.env.LENDLOOP_HMAC_SECRET,
    signatureHeader: request.headers.get(SIGNATURE_HEADER),
    timestampHeader: request.headers.get(TIMESTAMP_HEADER),
    method: request.method,
    path: getSignedRequestPath(url),
    body: rawBody,
  });

  if (!verification.valid) {
    if (verification.reason === "missing_secret") {
      console.error(
        "[LendLoop] LENDLOOP_HMAC_SECRET is not configured on Convex deployment."
      );
      return {
        ok: false,
        response: jsonResponse({ error: "Service unavailable" }, 503),
      };
    }

    return {
      ok: false,
      response: jsonResponse({ error: "Unauthorized" }, 401),
    };
  }

  return { ok: true };
}

interface ParsedWritebackPayload {
  loanId: string;
  idempotencyKey: string;
  status: "delivered" | "failed";
  summary?: string;
}

function parseWritebackPayload(
  rawBody: string
):
  | { ok: true; data: ParsedWritebackPayload }
  | { ok: false; response: Response } {
  let raw: unknown;
  try {
    raw = JSON.parse(rawBody);
  } catch {
    return {
      ok: false,
      response: jsonResponse({ error: "Invalid JSON body" }, 400),
    };
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {
      ok: false,
      response: jsonResponse({ error: "JSON body must be an object" }, 400),
    };
  }

  const record = raw as Record<string, unknown>;
  const loanId = typeof record.loanId === "string" ? record.loanId.trim() : "";
  const idempotencyKey =
    typeof record.idempotencyKey === "string"
      ? record.idempotencyKey.trim()
      : "";
  const status = record.status;

  if (!loanId) {
    return {
      ok: false,
      response: jsonResponse({ error: "loanId is required" }, 400),
    };
  }

  if (idempotencyKey.length < 1 || idempotencyKey.length > 200) {
    return {
      ok: false,
      response: jsonResponse(
        { error: "idempotencyKey must be between 1 and 200 characters" },
        400
      ),
    };
  }

  if (
    typeof status !== "string" ||
    !ALLOWED_WRITEBACK_STATUSES.has(status as "delivered" | "failed")
  ) {
    return {
      ok: false,
      response: jsonResponse(
        { error: "status must be either 'delivered' or 'failed'" },
        400
      ),
    };
  }

  let summary: string | undefined;
  if (record.summary !== undefined) {
    if (typeof record.summary !== "string") {
      return {
        ok: false,
        response: jsonResponse({ error: "summary must be a string" }, 400),
      };
    }
    const trimmedSummary = record.summary.trim();
    if (trimmedSummary.length > 500) {
      return {
        ok: false,
        response: jsonResponse(
          { error: "summary must be at most 500 characters" },
          400
        ),
      };
    }
    if (trimmedSummary.length > 0) {
      summary = trimmedSummary;
    }
  }

  return {
    ok: true,
    data: {
      loanId,
      idempotencyKey,
      status: status as "delivered" | "failed",
      summary,
    },
  };
}

http.route({
  path: "/api/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const auth = await authorizeN8nRequest(request, "");
    if (!auth.ok) {
      return auth.response;
    }

    const loans = await ctx.runQuery(
      internal.loans.getOverdueLoansInternal,
      {}
    );

    return jsonResponse({
      generatedAt: new Date().toISOString(),
      count: loans.length,
      loans,
    });
  }),
});

http.route({
  path: "/api/n8n/reminder-status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const auth = await authorizeN8nRequest(request, rawBody);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = parseWritebackPayload(rawBody);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = await ctx.runMutation(
      internal.loans.recordReminderStatusInternal,
      {
        loanId: parsed.data.loanId,
        idempotencyKey: parsed.data.idempotencyKey,
        status: parsed.data.status,
        summary:
          parsed.data.summary ??
          (parsed.data.status === "delivered"
            ? "Overdue reminder dispatched"
            : "Overdue reminder delivery failed"),
      }
    );

    if (!result.ok) {
      if (result.errorCode === "INVALID_LOAN_ID") {
        return jsonResponse({ error: "Invalid loanId" }, 400);
      }
      return jsonResponse({ error: "Loan not found" }, 404);
    }

    if (result.skipped) {
      return jsonResponse(
        {
          ok: true,
          recorded: false,
          duplicate: false,
          skipped: true,
          reason: result.reason,
        },
        200
      );
    }

    return jsonResponse(
      { ok: true, duplicate: result.duplicate, recorded: result.recorded },
      200
    );
  }),
});

http.route({
  path: "/api/n8n/notification-status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const auth = await authorizeN8nRequest(request, rawBody);
    if (!auth.ok) {
      return auth.response;
    }

    const parsed = parseWritebackPayload(rawBody);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = await ctx.runMutation(
      internal.loans.recordNotificationStatusInternal,
      {
        loanId: parsed.data.loanId,
        idempotencyKey: parsed.data.idempotencyKey,
        status: parsed.data.status,
        summary:
          parsed.data.summary ??
          (parsed.data.status === "delivered"
            ? "Loan notification dispatched"
            : "Loan notification delivery failed"),
      }
    );

    if (!result.ok) {
      if (result.errorCode === "INVALID_LOAN_ID") {
        return jsonResponse({ error: "Invalid loanId" }, 400);
      }
      return jsonResponse({ error: "Loan not found" }, 404);
    }

    return jsonResponse(
      { ok: true, duplicate: result.duplicate, recorded: result.recorded },
      200
    );
  }),
});

export default http;
