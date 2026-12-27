"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActivityRow } from "./activity";
import { api } from "./api";
import type { Group } from "./groups";
import type { PaymentPlan } from "./settlement";

/** One step of the visitor's session, as GET /api/v1/agent-activity sends it. */
export type ActivityEntry = Pick<ActivityRow, "seq" | "actor" | "step" | "tool" | "effect" | "authorizedBy" | "outcome" | "ref"> & {
  createdAt: string;
};

export interface ActivityLog {
  /** Oldest first. null until the first load. */
  entries: ActivityEntry[] | null;
  error: string | null;
  reload: () => void;
}

/** public/site.js sends this after it reports what the agents did in a turn. */
const ACTIVITY_REPORTED = "splitflow:activity";

/**
 * The visitor's agent activity, kept while they move between pages. Plans, imports and verified payments
 * also write to it, so a change in either reads it again.
 */
export function useActivityLog(groups: Group[] | null, plan: PaymentPlan | null): ActivityLog {
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ events: ActivityEntry[] }>("agent-activity")
      .then(({ events }) => {
        // Answers can arrive out of order, so keep the one with the latest event.
        setEntries((current) => ((current?.at(-1)?.seq ?? 0) > (events.at(-1)?.seq ?? 0) ? current : events));
        setError(null);
      })
      .catch((failure: Error) => setError(failure.message));
  }, []);

  useEffect(() => {
    if (groups) load();
  }, [groups, plan, load]);
  useEffect(() => {
    addEventListener(ACTIVITY_REPORTED, load);
    return () => removeEventListener(ACTIVITY_REPORTED, load);
  }, [load]);

  return { entries, error, reload: load };
}
