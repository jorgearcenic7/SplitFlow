import { ActorIcon, describeActor } from "@/components/ActorIcon";
import { card } from "@/components/styles";
import { listActivity } from "@/lib/activity";
import { visitorDemo } from "@/lib/visitor";

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone: "UTC" });

export default async function AgentActivityPage() {
  const { db, sessionId } = await visitorDemo();
  const events = await listActivity(db, sessionId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Agent activity</h1>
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
            const actor = describeActor(event);
            return (
              <li key={event.seq} className={card}>
                <div className="flex items-start gap-3.5">
                  <ActorIcon actor={actor} />
                  <div className="min-w-0 grow">
                    <p className={`text-sm font-bold ${actor.color}`}>{actor.name}</p>
                    <p className="font-semibold">{actor.action}</p>
                  </div>
                  <time dateTime={event.createdAt.toISOString()} className="shrink-0 text-sm text-muted">
                    {time.format(event.createdAt)} UTC
                  </time>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm sm:pl-12.5">
                  {event.tool && (
                    <>
                      <dt className="text-muted">Tool</dt>
                      <dd>
                        <code>{event.tool}</code>
                        {event.effect && <span className="ml-2 inline-block text-xs text-muted">effect: {event.effect}</span>}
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
