"use client";

import type { Cents, MemberId } from "@splitflow/domain";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { DEMO_GROUPS, type Group, type GroupExpense } from "./groups";
import { debtsOf, planPayment, type PaymentPlan, type PlanResult } from "./settlement";

interface Store {
  groups: Group[];
  persona: MemberId;
  plan: PaymentPlan | null;
  setPersona: (id: MemberId) => void;
  addExpense: (groupId: string, expense: GroupExpense) => void;
}

/** What public/site-actions.js reads: the same rules the page uses, for the agent. */
interface AgentPage {
  getState: () => { member: MemberId; debts: ReturnType<typeof debtsOf>; plan: PaymentPlan | null };
  planPayment: (args: { groupId: string; bankBalanceCents: Cents; reserveCents: Cents }) => PlanResult;
}

declare global {
  interface Window {
    splitflowPage?: AgentPage;
  }
}

const StoreContext = createContext<Store | null>(null);

/** In-memory demo state. It resets on reload until the SplitFlow API lands. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState(DEMO_GROUPS);
  const [persona, setPersonaState] = useState<MemberId>("mario");
  const [plan, setPlan] = useState<PaymentPlan | null>(null);

  // A plan is only valid for the debts it was made from.
  const setPersona = (id: MemberId) => {
    setPersonaState(id);
    setPlan(null);
  };
  const addExpense = (groupId: string, expense: GroupExpense) => {
    setGroups((current) => current.map((g) => (g.id === groupId ? { ...g, expenses: [...g.expenses, expense] } : g)));
    setPlan(null);
  };

  // The agent runs outside React, so it reads the latest state through a ref.
  const latest = useRef({ groups, persona, plan });
  useEffect(() => {
    latest.current = { groups, persona, plan };
  }, [groups, persona, plan]);

  useEffect(() => {
    window.splitflowPage = {
      getState: () => {
        const { groups, persona, plan } = latest.current;
        return { member: persona, debts: debtsOf(groups, persona), plan };
      },
      planPayment: (args) => {
        const { groups, persona } = latest.current;
        const result = planPayment(groups, persona, args);
        if (result.ok) {
          latest.current = { ...latest.current, plan: result };
          setPlan(result);
        }
        return result;
      },
    };
    return () => {
      delete window.splitflowPage;
    };
  }, []);

  return (
    <StoreContext.Provider value={{ groups, persona, plan, setPersona, addExpense }}>{children}</StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
