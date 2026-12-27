import { Check, Equal, Landmark } from "lucide-react";
import type { ActivityEntry } from "@/lib/activity-log";
import { Mark } from "./Logo";

const CIRCLE = "flex size-9 shrink-0 items-center justify-center rounded-full border";

/** An event's author, as a name and a round icon. Tool calls start with the network that ran them: "Tessel Bank · …". */
export function describeActor({ actor, step }: Pick<ActivityEntry, "actor" | "step">) {
  const [network, action] = step.includes(" · ") ? step.split(" · ") : [undefined, step];
  if (actor === "person") return { name: "You", color: "text-brand", action, icon: <Check className="size-4.5" />, circle: "border-brand bg-brand text-white" };
  if (actor === "bank" || network === "Tessel Bank") {
    return { name: actor === "bank" ? "Tessel Bank" : "Tessel Bank agent", color: "text-owed", action, icon: <Landmark className="size-4.5" />, circle: "border-line bg-surface text-owed" };
  }
  if (actor === "agent") return { name: "SplitFlow agent", color: "text-muted", action, icon: <Mark className="size-5 text-brand" />, circle: "border-line bg-surface" };
  return { name: "SplitFlow code, not AI", color: "text-muted", action, icon: <Equal className="size-4.5" />, circle: "border-line bg-surface" };
}

export function ActorIcon({ actor }: { actor: ReturnType<typeof describeActor> }) {
  return (
    <span aria-hidden="true" className={`${CIRCLE} ${actor.circle}`}>
      {actor.icon}
    </span>
  );
}
