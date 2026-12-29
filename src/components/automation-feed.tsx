"use client";

import { Activity, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { formatRelativeTime } from "@/lib/format";

export interface AutomationEventItem {
  _id: string;
  eventType: string;
  workflowName: string;
  summary: string;
  status: "queued" | "delivered" | "failed";
  createdAt: number;
}

export function AutomationActivityFeed({
  events,
}: {
  events: AutomationEventItem[];
}) {
  if (!events || events.length === 0) {
    return (
      <div className="mt-3 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-500 flex items-center gap-2">
        <Activity className="h-3.5 w-3.5 text-stone-400 shrink-0" />
        <span>No automation activity recorded yet.</span>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-md border border-stone-200 bg-stone-50/70 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-500 mb-1.5">
        <Activity className="h-3 w-3" />
        <span>Automation Activity</span>
      </div>
      <ul className="space-y-1.5">
        {events.map((ev) => (
          <li
            key={ev._id}
            className="flex items-center justify-between gap-3 text-xs text-stone-700"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {ev.status === "delivered" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : ev.status === "failed" ? (
                <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              )}
              <span className="truncate">{ev.summary}</span>
            </span>
            <span className="text-[11px] text-stone-400 tabular-nums shrink-0">
              {formatRelativeTime(ev.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
