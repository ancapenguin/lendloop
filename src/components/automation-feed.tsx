"use client";

import { formatRelativeTime } from "@/lib/format";

export interface AutomationEventItem {
  _id: string;
  eventType: string;
  workflowName: string;
  summary: string;
  status: "queued" | "delivered" | "failed";
  createdAt: number;
}

function formatTimeStamp(timestampMs: number): string {
  const date = new Date(timestampMs);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function AutomationActivityFeed({
  events,
}: {
  events: AutomationEventItem[];
}) {
  if (!events || events.length === 0) {
    return (
      <p className="mt-3 text-[13px] text-[#6B6E76]">No activity yet.</p>
    );
  }

  return (
    <div className="mt-3">
      <p className="text-[13px] text-[#6B6E76]">Activity</p>
      <ul className="mt-1 space-y-0.5">
        {events.map((ev) => (
          <li
            key={ev._id}
            className="flex items-baseline gap-3 text-sm text-[#45474D]"
          >
            <span className="w-11 shrink-0 text-[#6B6E76] tabular-nums">
              {formatTimeStamp(ev.createdAt)}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {ev.summary}
              {ev.status === "failed" && (
                <span className="text-[#B42318]"> · Failed</span>
              )}
              {ev.status === "queued" && (
                <span className="text-[#6B6E76]"> · Queued</span>
              )}
            </span>
            <span className="hidden shrink-0 text-[13px] text-[#6B6E76] tabular-nums sm:inline">
              {formatRelativeTime(ev.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
