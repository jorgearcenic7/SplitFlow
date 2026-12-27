import { card } from "@/components/styles";
import { listActivity, type Actor } from "@/lib/activity";
import { visitorDemo } from "@/lib/visitor";

const ACTORS: Record<Actor, { label: string; className: string }> = {
  agent: { label: "AI", className: "bg-ink text-white" },
  code: { label: "Code", className: "bg-sunken text-ink" },
  person: { label: "You", className: "bg-notice text-notice-ink" },
  bank: { label: "OpenBank", className: "bg-owed-soft text-owed" },
};

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone: "UTC" });

export default async function AgentActivityPage() {
  const { db, sessionId } = await visitorDemo();
  const events = await listActivity(db, sessionId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Agent activity</h1>
        <p className="mt-1 max-w-prose text-muted">
          Every step of your session: what was done, with which tool, and who authorized it. The AI never sets amounts:
          our code calculates them and OpenBank confirms every payment in its own window.
        </p>
      </div>

      {events.length === 0 ? (
        <p className={`${card} text-muted`}>
          No activity yet. Ask the assistant what you owe to start.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {events.map((event) => {
            const actor = ACTORS[event.actor as Actor] ?? ACTORS.code;
            return (
              <li key={event.seq} className={card}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${actor.className}`}>{actor.label}</span>
                  <span className="font-medium">{event.step}</span>
                  <time dateTime={event.createdAt.toISOString()} className="ml-auto text-xs text-muted tabular-nums">
                    {time.format(event.createdAt)} UTC
                  </time>
                </div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {event.tool && (
                    <>
                      <dt className="text-muted">Tool</dt>
                      <dd>
                        <code>{event.tool}</code>
                        {event.effect && <span className="ml-2 text-xs text-muted">effect: {event.effect}</span>}
                      </dd>
                    </>
                  )}
                  {event.authorizedBy && (
                    <>
                      <dt className="text-muted">Authorized by</dt>
                      <dd>{event.authorizedBy}</dd>
                    </>
                  )}
                  <dt className="text-muted">Outcome</dt>
                  <dd className="min-w-0 break-words">{event.outcome}</dd>
                  {event.ref && (
                    <>
                      <dt className="text-muted">Reference</dt>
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
