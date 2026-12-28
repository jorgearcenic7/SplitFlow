"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ActorIcon, describeActor } from "./ActorIcon";
import { sectionTitle } from "./styles";

const SHOWN = 8;

/** The latest steps of both agents, the code and the visitor. Shows nothing until something happens. */
export function AgentLog() {
  const { entries } = useStore().activity;
  if (!entries?.length) return null;
  return (
    <section aria-labelledby="agent-log" className="order-3 col-span-full">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id="agent-log" className={sectionTitle}>Agent log</h2>
        <Link href="/agent-activity" className="text-sm font-semibold text-brand hover:underline">
          See every step
        </Link>
      </div>
      <ol>
        {entries.slice(-SHOWN).map((event) => {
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
