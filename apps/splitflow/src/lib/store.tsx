"use client";

import type { MemberId } from "@splitflow/domain";
import { createContext, useContext, useState, type ReactNode } from "react";
import { DEMO_GROUPS, type Group, type GroupExpense } from "./groups";

interface Store {
  groups: Group[];
  persona: MemberId;
  setPersona: (id: MemberId) => void;
  addExpense: (groupId: string, expense: GroupExpense) => void;
}

const StoreContext = createContext<Store | null>(null);

/** In-memory demo state. It resets on reload until the SplitFlow API lands. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState(DEMO_GROUPS);
  const [persona, setPersona] = useState<MemberId>("mario");

  const addExpense = (groupId: string, expense: GroupExpense) =>
    setGroups((current) => current.map((g) => (g.id === groupId ? { ...g, expenses: [...g.expenses, expense] } : g)));

  return <StoreContext.Provider value={{ groups, persona, setPersona, addExpense }}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
