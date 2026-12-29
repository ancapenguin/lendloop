import { ConvexError } from "convex/values";

export type IdempotencyOutcome = "delivered" | "failed";

export interface IdempotencyRecord {
  key: string;
  endpoint: string;
  loanId?: string;
  status: IdempotencyOutcome;
  processedAt: number;
  resultSummary: string;
}

export interface IdempotencyStore {
  getKey(key: string): Promise<IdempotencyRecord | null>;
  upsertKey(entry: IdempotencyRecord): Promise<void>;
}

export interface IdempotentExecutionResult<T> {
  duplicate: boolean;
  result?: T;
}

/**
 * Ensures retried webhook write-backs from n8n execute successful side effects
 * at most once per deterministic idempotencyKey.
 *
 * A `"failed"` attempt is recorded for observability without permanently
 * locking the key — a subsequent `"delivered"` retry can succeed and update
 * the record. Once `"delivered"`, all further retries are idempotently ignored.
 */
export async function executeIdempotently<T>(params: {
  store: IdempotencyStore;
  key: string;
  endpoint: string;
  loanId?: string;
  outcome?: IdempotencyOutcome;
  summary: string;
  nowMs?: number;
  run: () => Promise<T>;
}): Promise<IdempotentExecutionResult<T>> {
  const normalizedKey = params.key.trim();
  if (normalizedKey.length < 1 || normalizedKey.length > 200) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "idempotencyKey must be between 1 and 200 characters.",
    });
  }

  const existing = await params.store.getKey(normalizedKey);
  if (existing && existing.status === "delivered") {
    return { duplicate: true };
  }

  const result = await params.run();

  await params.store.upsertKey({
    key: normalizedKey,
    endpoint: params.endpoint,
    loanId: params.loanId,
    status: params.outcome ?? "delivered",
    processedAt: params.nowMs ?? Date.now(),
    resultSummary: params.summary,
  });

  return { duplicate: false, result };
}
