"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ResetDemoButton } from "./ResetDemoButton";
import { field } from "./styles";

const PERSONAS = [
  { id: "mario", label: "Mario (pays)" },
  { id: "jorge", label: "Jorge (gets paid)" },
  { id: "gonzalo", label: "Gonzalo" },
];

export function Header({ openbankOrigin }: { openbankOrigin: string }) {
  const { persona, setPersona } = useStore();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <Link href="/dashboard" className="mr-auto py-1 text-xl font-bold text-emerald-700">
          SplitFlow
        </Link>
        <Link href="/agent-activity" className="py-2 text-sm text-slate-600 hover:text-emerald-700">
          Agent activity
        </Link>
        <ResetDemoButton openbankOrigin={openbankOrigin} />
        <label className="flex w-full items-center gap-2 text-sm text-slate-600 sm:w-auto">
          Viewing as
          <select value={persona} onChange={(e) => setPersona(e.target.value)} className={`${field} grow`}>
            {PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="bg-amber-50 px-4 py-1 text-center text-xs text-amber-800">
        Demo mode: all people, groups and amounts are synthetic, and only you see your changes.
      </p>
    </header>
  );
}
