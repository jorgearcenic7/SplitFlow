"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { ResetDemoButton } from "./ResetDemoButton";

const PERSONAS = [
  { id: "mario", label: "Mario (pays)" },
  { id: "jorge", label: "Jorge (gets paid)" },
  { id: "gonzalo", label: "Gonzalo" },
];

export function Header({ openbankOrigin }: { openbankOrigin: string }) {
  const { persona, setPersona } = useStore();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/dashboard" className="text-xl font-bold text-emerald-700">
          SplitFlow
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/agent-activity" className="text-sm text-slate-600 hover:text-emerald-700">
            Agent activity
          </Link>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Viewing as
            <select
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-900"
            >
              {PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <ResetDemoButton openbankOrigin={openbankOrigin} />
        </div>
      </div>
      <p className="bg-amber-50 px-4 py-1 text-center text-xs text-amber-800">
        Demo mode: all people, groups and amounts are synthetic, and only you see your changes.
      </p>
    </header>
  );
}
