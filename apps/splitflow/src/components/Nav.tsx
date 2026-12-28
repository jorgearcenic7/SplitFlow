"use client";

import { ArrowUp, ChartNoAxesGantt, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { groupsOf } from "@/lib/groups";
import type { AssistantScene } from "@/lib/tour";
import { useStore } from "@/lib/store";
import { openAssistant, useAssistantScene } from "./Assistant";
import { Mark } from "./Logo";
import { NewGroupDialog } from "./NewGroupDialog";

const LINKS = [
  { href: "/dashboard", label: "Groups", icon: LayoutGrid },
  { href: "/agent-activity", label: "Agent activity", icon: ChartNoAxesGantt },
];

function useCurrent() {
  const path = usePathname();
  // A group belongs to "Groups"; the landing page belongs to neither link.
  const section = path === "/" ? null : path.startsWith("/agent-activity") ? "/agent-activity" : "/dashboard";
  return (href: string) => (href === section ? "page" : undefined);
}

/** The landing page's links, on screens wide enough for the agent to sit next to the page. */
export function LandingNav() {
  return (
    <nav aria-label="Main" className="hidden gap-7 lg:flex">
      {LINKS.map(({ href, label }) => (
        <Link key={href} href={href} className="flex min-h-11 items-center text-[15px] font-semibold hover:text-brand">
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The desktop menu: the pages, and the visitor's groups under theirs. */
export function SideNav() {
  const { groups, persona } = useStore();
  const path = usePathname();
  const current = useCurrent();
  const [creating, setCreating] = useState(false);
  const [groupsLink, activityLink] = LINKS.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={current(href)}
      className="flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-medium text-muted hover:text-ink aria-[current=page]:bg-side-active aria-[current=page]:font-semibold aria-[current=page]:text-ink"
    >
      <Icon aria-hidden="true" className="size-5" />
      {label}
    </Link>
  ));
  const subItem = "flex min-h-10 w-full items-center rounded-xl pr-2 pl-10 text-left text-sm";
  return (
    <nav aria-label="Main" className="hidden min-h-0 flex-col gap-0.5 lg:flex">
      {groupsLink}
      <ul className="min-h-0 overflow-y-auto">
        {groupsOf(groups ?? [], persona).map(({ id, name }) => (
          <li key={id}>
            <Link href={`/groups/${id}`} aria-current={path === `/groups/${id}` ? "page" : undefined} className={`${subItem} text-muted hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink`}>
              <span className="truncate">{name}</span>
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => setCreating(true)} className={`${subItem} text-brand hover:underline`}>
            New group
          </button>
        </li>
      </ul>
      {activityLink}
      {creating && <NewGroupDialog onClose={() => setCreating(false)} />}
    </nav>
  );
}

function agentBarText(scene: AssistantScene, hasPlan: boolean): string {
  if (scene === "consent" || scene === "window") return "The agent needs your answer";
  if (scene !== "idle") return "The agent is working…";
  return hasPlan ? "Continue with the agent" : "Ask the agent to pay or plan";
}

/** Phones and tablets: the agent, always one tap away, and the pages at the thumb. */
export function BottomNav() {
  const current = useCurrent();
  const scene = useAssistantScene();
  const { plan } = useStore();
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="px-3 py-2">
        <button type="button" onClick={openAssistant} className="flex min-h-15 w-full items-center gap-3 rounded-2xl bg-night py-2 pr-2.5 pl-3.5 text-left font-semibold text-white">
          <Mark className="size-7.5 shrink-0 text-night-mark" />
          <span className="grow">{agentBarText(scene, plan !== null)}</span>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand">
            <ArrowUp aria-hidden="true" className="size-5" />
          </span>
        </button>
      </div>
      <nav aria-label="Main" className="flex border-t border-line px-4 py-1.5">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={current(href)}
            className="flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-medium text-muted aria-[current=page]:font-semibold aria-[current=page]:text-brand"
          >
            <Icon aria-hidden="true" className="size-5.5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
