import type {
  LoanStatus,
  ToolAvailability,
  ToolCategory,
  ToolCondition,
} from "@convex/lib/domain";

const CATEGORY_LABELS: Record<ToolCategory, string> = {
  "power tools": "Power Tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  other: "Other",
};

const CONDITION_LABELS: Record<ToolCondition, string> = {
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
};

const STATUS_LABELS: Record<LoanStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  returned: "Returned",
  cancelled: "Cancelled",
};

const AVAILABILITY_LABELS: Record<ToolAvailability, string> = {
  available: "Available",
  loaned: "Loaned",
  overdue: "Overdue",
};

export function formatCategory(category: ToolCategory): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function formatCondition(condition: ToolCondition): string {
  return CONDITION_LABELS[condition] ?? condition;
}

export function formatLoanStatus(status: LoanStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function formatAvailability(availability: ToolAvailability): string {
  return AVAILABILITY_LABELS[availability] ?? availability;
}

/**
 * Returns today's calendar date in the user's local timezone (`YYYY-MM-DD`).
 */
export function getLocalTodayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatRelativeTime(
  timestampMs: number,
  nowMs = Date.now()
): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong."
): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (typeof data === "string" && data.trim().length > 0) {
      return data.trim();
    }
    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string"
    ) {
      const msg = (data as { message: string }).message.trim();
      if (msg.length > 0) {
        return msg;
      }
    }
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  return fallback;
}
