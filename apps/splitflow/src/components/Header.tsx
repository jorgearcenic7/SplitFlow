"use client";

import { ChevronDown, Menu, Route } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { TOUR_HREF } from "@/lib/tour";
import { Logo } from "./Logo";
import { LandingNav, SideNav } from "./Nav";
import { ResetDemoButton } from "./ResetDemoButton";

const PERSONAS = [
  { id: "mario", label: "Mario (pays)" },
  { id: "jorge", label: "Jorge (gets paid)" },
  { id: "gonzalo", label: "Gonzalo" },
];

function PersonaPicker() {
  const { persona, setPersona } = useStore();
  return (
    <label className="flex flex-col gap-1.5 text-[13px] text-muted lg:px-2">
      <span className="max-lg:sr-only">Viewing as</span>
      <span className="relative flex items-center">
        <select
          data-tour="persona"
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
          className="min-h-11 w-38 appearance-none truncate rounded-xl border border-control bg-surface pr-9 pl-3 text-base font-semibold text-ink sm:text-[15px] lg:w-full"
        >
          {PERSONAS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 size-4 text-ink" />
      </span>
    </label>
  );
}

/** The menu beside every page, or the bar on top of it on phones, whose menu button shows the demo's tools. */
export function Header({ openbankOrigin }: { openbankOrigin: string }) {
  const onLanding = usePathname() === "/";
  const [menuOpen, setMenuOpen] = useState(false);

  if (onLanding) {
    return (
      <header className="flex items-center justify-between gap-6 px-4 py-3 lg:mx-auto lg:w-full lg:max-w-5xl lg:px-14 lg:py-6">
        <Link href="/" className="flex min-h-11 items-center">
          <Logo />
        </Link>
        <LandingNav />
      </header>
    );
  }
  return (
    <header className="flex flex-wrap items-center gap-x-1 gap-y-2 border-b border-line px-4 sm:gap-x-2 py-2 lg:sticky lg:top-0 lg:z-30 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:border-r lg:border-b-0 lg:bg-side lg:px-3 lg:py-5">
      <Link href="/" className="mr-auto flex min-h-11 items-center lg:mr-0 lg:px-2">
        <Logo />
      </Link>
      <SideNav />
      <div className="lg:order-1">
        <PersonaPicker />
      </div>
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={menuOpen}
        aria-controls="demo-tools"
        onClick={() => setMenuOpen(!menuOpen)}
        className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-sunken lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5.5" />
      </button>
      <div id="demo-tools" className={`${menuOpen ? "flex" : "hidden"} w-full flex-wrap items-center justify-between gap-x-4 px-1 lg:mt-auto lg:flex lg:flex-col lg:items-start lg:px-2`}>
        <p className="text-[13px] text-muted">Synthetic demo data, only yours</p>
        <Link href={TOUR_HREF} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium whitespace-nowrap hover:text-brand">
          <Route aria-hidden="true" className="size-4" />
          Guided tour
        </Link>
        <ResetDemoButton openbankOrigin={openbankOrigin} />
      </div>
    </header>
  );
}
