"use client";

import { ChartNoAxesGantt, LayoutGrid, MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Groups", icon: LayoutGrid },
  { href: "/agent-activity", label: "Agent activity", icon: ChartNoAxesGantt },
];

function useCurrent() {
  const onActivity = usePathname().startsWith("/agent-activity");
  return (href: string) => ((href === "/agent-activity") === onActivity ? "page" : undefined);
}

/** The header's links, on screens wide enough for the assistant to sit next to the page. */
export function TopNav() {
  const current = useCurrent();
  return (
    <nav aria-label="Main" className="hidden gap-1 lg:flex">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={current(href)}
          className="flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium text-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Phones and tablets: the same links at the thumb, plus a jump to the assistant below the page. */
export function BottomNav() {
  const current = useCurrent();
  const item =
    "flex min-h-13 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink";
  const [groups, activity] = LINKS.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} aria-current={current(href)} className={item}>
      <Icon aria-hidden="true" className="size-5.5" />
      {label}
    </Link>
  ));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface px-4 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      {groups}
      <a href="#assistant" className={item}>
        <MessageSquare aria-hidden="true" className="size-5.5" />
        Assistant
      </a>
      {activity}
    </nav>
  );
}
