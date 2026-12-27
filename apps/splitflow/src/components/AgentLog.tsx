"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ActivityRow } from "@/lib/activity";
import { useStore } from "@/lib/store";
import { ActorIcon, describeActor } from "./ActorIcon";
import { card } from "./styles";

type LogEvent = Pick<ActivityRow, "seq" | "actor" | "step" | "outcome">;

/** public/site.js sends this after it reports what the agents did in a turn. */
const ACTIVITY_REPORTED = "splitflow:activity";
const SHOWN = 8;

/** The latest steps of both agents, the code and the visitor. Shows nothing until something happens. */
export function AgentLog() {
  const { groups, plan } = useStore();
  const [events, setEvents] = useState<LogEvent[]>([]);

  // Plans, imports and verified payments also write to the log, so a change in either reads it again.
  useEffect(() => {
    let current = true;
    const load = () =>
      fetch("/api/v1/agent-activity")
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`SplitFlow answered ${response.status}.`))))
        .then((body: { events: LogEvent[] }) => current && setEvents(body.events))
        .catch((error) => console.error("Could not load the agent log", error));
    void load();
    addEventListener(ACTIVITY_REPORTED, load);
    return () => {
      current = false;
      removeEventListener(ACTIVITY_REPORTED, load);
    };
  }, [groups, plan]);

  if (events.length === 0) return null;
  return (
    <section aria-labelledby="agent-log" className={card}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id="agent-log" className="text-xl font-bold">Agent log</h2>
        <Link href="/agent-activity" className="text-sm font-semibold text-brand hover:underline">
          See every step
        </Link>
      </div>
      <ol>
        {events.slice(-SHOWN).map((event) => {
          const actor = describeActor(event);
          return (
            <li key={event.seq} className="relative flex gap-3.5 pb-5 last:pb-0 not-last:before:absolute not-last:before:top-9 not-last:before:bottom-0 not-last:before:left-4.25 not-last:before:w-0.5 not-last:before:bg-line">
              <ActorIcon actor={actor} />
              <div className="min-w-0 pt-0.5">
                <p className={`text-sm font-bold ${actor.color}`}>{actor.name}</p>
                <p className="leading-snug">{actor.action}</p>
                <p className="text-sm leading-snug text-muted">{event.outcome}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
