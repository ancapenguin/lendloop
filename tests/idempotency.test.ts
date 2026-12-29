import { describe, expect, it } from "vitest";
import { ConvexError } from "convex/values";
import { buildOverdueReminderIdempotencyKey } from "@convex/lib/domain";
import {
  executeIdempotently,
  type IdempotencyRecord,
  type IdempotencyStore,
} from "@convex/lib/idempotency";

function createMemoryStore(): {
  records: Map<string, IdempotencyRecord>;
  store: IdempotencyStore;
} {
  const records = new Map<string, IdempotencyRecord>();
  const store: IdempotencyStore = {
    async getKey(key) {
      return records.get(key) ?? null;
    },
    async upsertKey(entry) {
      records.set(entry.key, entry);
    },
  };
  return { records, store };
}

describe("Idempotent webhook write-back handling", () => {
  it("allows retry after a failed attempt, then deduplicates subsequent delivered retries", async () => {
    const { records, store } = createMemoryStore();

    const loanState = {
      loanId: "loan_42",
      reminderCount: 0,
      automationEvents: [] as Array<{
        idempotencyKey: string;
        status: "delivered" | "failed";
        summary: string;
      }>,
    };

    const recordReminderWriteback = async (
      idempotencyKey: string,
      status: "delivered" | "failed",
      summary: string
    ) =>
      executeIdempotently({
        store,
        key: idempotencyKey,
        endpoint: "/api/n8n/reminder-status",
        loanId: loanState.loanId,
        outcome: status,
        summary,
        run: async () => {
          if (status === "delivered") {
            loanState.reminderCount += 1;
          }
          loanState.automationEvents.push({
            idempotencyKey,
            status,
            summary,
          });
          return { recorded: true };
        },
      });

    const day1Key = buildOverdueReminderIdempotencyKey("loan_42", "2026-12-29");
    expect(day1Key).toBe("overdue:loan_42:2026-12-29");

    // 1. Initial failed attempt records failure WITHOUT locking the key
    const failedAttempt = await recordReminderWriteback(
      day1Key,
      "failed",
      "Temporary sink timeout"
    );
    expect(failedAttempt).toEqual({
      duplicate: false,
      result: { recorded: true },
    });
    expect(loanState.reminderCount).toBe(0);
    expect(loanState.automationEvents).toHaveLength(1);
    expect(records.get(day1Key)?.status).toBe("failed");

    // 2. Subsequent successful retry with the SAME key succeeds and upgrades status to delivered
    const successfulRetry = await recordReminderWriteback(
      day1Key,
      "delivered",
      "Overdue reminder sent"
    );
    expect(successfulRetry).toEqual({
      duplicate: false,
      result: { recorded: true },
    });
    expect(loanState.reminderCount).toBe(1);
    expect(loanState.automationEvents).toHaveLength(2);
    expect(records.get(day1Key)?.status).toBe("delivered");

    // 3. Further retries after delivered are deduplicated cleanly
    const duplicateRetry = await recordReminderWriteback(
      day1Key,
      "delivered",
      "Overdue reminder sent"
    );
    expect(duplicateRetry).toEqual({ duplicate: true });
    expect(loanState.reminderCount).toBe(1);
    expect(loanState.automationEvents).toHaveLength(2);

    // 4. Next day's deterministic key executes cleanly
    const day2Key = buildOverdueReminderIdempotencyKey("loan_42", "2026-12-30");
    const nextDay = await recordReminderWriteback(
      day2Key,
      "delivered",
      "Overdue reminder sent"
    );
    expect(nextDay).toEqual({ duplicate: false, result: { recorded: true } });
    expect(loanState.reminderCount).toBe(2);
    expect(loanState.automationEvents).toHaveLength(3);
  });

  it("rejects empty or oversized idempotency keys with ConvexError", async () => {
    const { store } = createMemoryStore();

    await expect(
      executeIdempotently({
        store,
        key: "   ",
        endpoint: "/api/n8n/reminder-status",
        summary: "test",
        run: async () => true,
      })
    ).rejects.toBeInstanceOf(ConvexError);

    await expect(
      executeIdempotently({
        store,
        key: "x".repeat(201),
        endpoint: "/api/n8n/reminder-status",
        summary: "test",
        run: async () => true,
      })
    ).rejects.toBeInstanceOf(ConvexError);
  });
});
