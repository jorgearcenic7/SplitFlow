import Link from "next/link";
import { listActivity, type Actor } from "@/lib/activity";
import { visitorDemo } from "@/lib/visitor";

const ACTORS: Record<Actor, { label: string; className: string }> = {
  agent: { label: "AI", className: "bg-violet-100 text-violet-800" },
  code: { label: "Code", className: "bg-sky-100 text-sky-800" },
  person: { label: "You", className: "bg-amber-100 text-amber-800" },
  bank: { label: "OpenBank", className: "bg-teal-100 text-teal-800" },
};

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone: "UTC" });

export default async function AgentActivityPage() {
  const { db, sessionId } = await visitorDemo();
  const events = await listActivity(db, sessionId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/dashboard" className="inline-block py-2 text-sm text-emerald-700 hover:underline">
          ← All groups
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Agent activity</h1>
        <p className="text-slate-600">
          Every step of your session: what was done, with which tool, and who authorized it. The AI never sets amounts:
          our code calculates them and OpenBank confirms every payment in its own window.
        </p>
      </div>

      {events.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-500 shadow-sm">
          No activity yet. Ask the assistant what you owe to start.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {events.map((event) => {
            const actor = ACTORS[event.actor as Actor] ?? ACTORS.code;
            return (
              <li key={event.seq} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${actor.className}`}>{actor.label}</span>
                  <span className="font-medium">{event.step}</span>
                  <time dateTime={event.createdAt.toISOString()} className="ml-auto text-xs text-slate-500 tabular-nums">
                    {time.format(event.createdAt)} UTC
                  </time>
                </div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {event.tool && (
                    <>
                      <dt className="text-slate-500">Tool</dt>
                      <dd>
                        <code>{event.tool}</code>
                        {event.effect && <span className="ml-2 text-xs text-slate-500">effect: {event.effect}</span>}
                      </dd>
                    </>
                  )}
                  {event.authorizedBy && (
                    <>
                      <dt className="text-slate-500">Authorized by</dt>
                      <dd>{event.authorizedBy}</dd>
                    </>
                  )}
                  <dt className="text-slate-500">Outcome</dt>
                  <dd className="min-w-0 break-words">{event.outcome}</dd>
                  {event.ref && (
                    <>
                      <dt className="text-slate-500">Reference</dt>
                      <dd>
                        <code className="break-all text-xs">{event.ref}</code>
                      </dd>
                    </>
                  )}
                </dl>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
