"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { Avatar } from "./Avatar";
import { TopNav } from "./Nav";
import { ResetDemoButton } from "./ResetDemoButton";
import { demoLabel } from "./styles";

const PERSONAS = [
  { id: "mario", name: "Mario", label: "Mario (pays)" },
  { id: "jorge", name: "Jorge", label: "Jorge (gets paid)" },
  { id: "gonzalo", name: "Gonzalo", label: "Gonzalo" },
];

function Logo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 26 26" className="size-6.5">
      <rect width="26" height="11" rx="5.5" className="fill-owed" />
      <rect y="14" width="11" height="12" rx="5.5" className="fill-ink" />
      <rect x="14" y="14" width="12" height="12" rx="6" className="fill-peach" />
    </svg>
  );
}

function PersonaPicker() {
  const { persona, setPersona } = useStore();
  const current = PERSONAS.find((p) => p.id === persona) ?? PERSONAS[0]!;
  return (
    <label className="relative flex items-center">
      <span className="sr-only">Viewing as</span>
      <Avatar member={current} className="pointer-events-none absolute left-1.5 size-8" />
      <select
        value={persona}
        onChange={(e) => setPersona(e.target.value)}
        className="min-h-11 cursor-pointer appearance-none rounded-full bg-surface pr-9 pl-12 text-base font-medium sm:text-sm"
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
  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3 lg:py-5">
      <Link href="/dashboard" className="flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight">
        <Logo />
        SplitFlow
      </Link>
      <TopNav />
      {/* Phones: the demo label and its reset take a second row, below the logo and the persona. */}
      <div className="order-last flex w-full items-center justify-between gap-3 sm:order-none sm:ml-auto sm:w-auto">
        <p className={demoLabel}>Synthetic demo data, only yours</p>
        <ResetDemoButton openbankOrigin={openbankOrigin} />
      </div>
      <div className="ml-auto sm:ml-0">
        <PersonaPicker />
      </div>
    </header>
  );
}
