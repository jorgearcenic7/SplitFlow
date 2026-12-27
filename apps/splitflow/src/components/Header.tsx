"use client";

import { ChevronDown, Route } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { TOUR_HREF } from "@/lib/tour";
import { Logo } from "./Logo";
import { TopNav } from "./Nav";
import { ResetDemoButton } from "./ResetDemoButton";
import { primaryButton } from "./styles";

const PERSONAS = [
  { id: "mario", label: "Mario (pays)" },
  { id: "jorge", label: "Jorge (gets paid)" },
  { id: "gonzalo", label: "Gonzalo" },
];

function PersonaPicker() {
  const { persona, setPersona } = useStore();
  return (
    <label className="relative flex items-center">
      <span className="sr-only">Viewing as</span>
      <select
        data-tour="persona"
        value={persona}
        onChange={(e) => setPersona(e.target.value)}
        className="min-h-11 cursor-pointer appearance-none rounded-xl border border-line bg-surface pr-9 pl-4 text-base font-bold sm:text-[15px]"
      >
        {PERSONAS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 size-4" />
    </label>
  );
}

export function Header({ openbankOrigin }: { openbankOrigin: string }) {
  const onLanding = usePathname() === "/";
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 sm:gap-x-6 lg:min-h-19 lg:px-8 lg:py-0">
        <Link href="/" className="flex min-h-11 items-center">
          <Logo />
        </Link>
        <TopNav />
        {onLanding ? (
          <Link href="/groups/rome" className={`${primaryButton} ml-auto`}>
            Open the demo
          </Link>
        ) : (
          <>
            {/* Phones: the demo label and its reset take a second row, below the logo and the persona. */}
            <div className="order-last flex w-full items-center justify-between gap-5 sm:order-none sm:ml-auto sm:w-auto">
              <p className="text-sm text-muted">Synthetic demo data, only yours</p>
              <div className="flex items-center gap-3">
                <Link href={TOUR_HREF} className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-medium whitespace-nowrap hover:text-brand">
                  <Route aria-hidden="true" className="size-4" />
                  Guided tour
                </Link>
                <ResetDemoButton openbankOrigin={openbankOrigin} />
              </div>
            </div>
            <div className="ml-auto sm:ml-0">
              <PersonaPicker />
            </div>
          </>
        )}
      </div>
    </header>
  );
}
