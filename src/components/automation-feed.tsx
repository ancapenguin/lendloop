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
      <div className="mt-4 border-t border-[#D8DEE6] pt-3 font-mono text-[11px] text-[#728090]">
        No activity logged yet.
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-[#D8DEE6] pt-3">
      <div className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#728090]">
        Activity Log
      </div>
      <ul className="space-y-1">
        {events.map((ev) => {
          const dotColor =
            ev.status === "delivered"
              ? "bg-[#15803D]"
              : ev.status === "failed"
                ? "bg-[#B91C1C]"
                : "bg-[#B45309]";

          return (
            <li
              key={ev._id}
              className="flex items-baseline justify-between gap-4 font-mono text-xs text-[#4E5B69]"
            >
              <span className="flex min-w-0 items-baseline gap-2">
                <span
                  aria-hidden="true"
                  className={`inline-block h-1.5 w-1.5 shrink-0 translate-y-[-1px] ${dotColor}`}
                />
                <span className="shrink-0 text-[#728090] tabular-nums">
                  {formatTimeStamp(ev.createdAt)}
                </span>
                <span aria-hidden="true" className="text-[#D8DEE6]">
                  ·
                </span>
                <span className="truncate text-[#0F1419]">{ev.summary}</span>
              </span>
              <span className="shrink-0 text-[11px] text-[#728090] tabular-nums">
                {formatRelativeTime(ev.createdAt)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
