"use client";

import type { Cents, MemberId } from "@splitflow/domain";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Group, NewExpense } from "./groups";
import { debtsOf, type PaymentPlan, type PlanResult } from "./settlement";

interface Store {
  /** null while the groups load. */
  groups: Group[] | null;
  loadError: string | null;
  persona: MemberId;
  plan: PaymentPlan | null;
  setPersona: (id: MemberId) => void;
  /** Saves the expense through the API. Throws with a readable message when it is refused. */
  addExpense: (groupId: string, expense: NewExpense) => Promise<void>;
  /**
   * Asks SplitFlow to check the plan's payment with OpenBank. When the bank paid it, the debt is
   * updated and the plan cleared. Throws with a readable message when the bank cannot be reached.
   */
  reconcilePlan: () => Promise<"paid" | "unpaid">;
}

/** What public/site-actions.js reads: the same rules the page uses, for the agent. */
interface AgentPage {
  getState: () => { member: MemberId; debts: ReturnType<typeof debtsOf>; plan: PaymentPlan | null };
  planPayment: (args: { groupId: string; bankBalanceCents: Cents; reserveCents: Cents }) => Promise<PlanResult>;
}

declare global {
  interface Window {
    splitflowPage?: AgentPage;
  }
}

const StoreContext = createContext<Store | null>(null);

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error?.message ?? `SplitFlow answered ${response.status}.`);
  }
  return body as T;
}

/** Demo state: groups come from the SplitFlow API; the persona and plan live in the page. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [persona, setPersonaState] = useState<MemberId>("mario");
  const [plan, setPlan] = useState<PaymentPlan | null>(null);

  useEffect(() => {
    api<{ groups: Group[] }>("groups")
      .then((body) => setGroups(body.groups))
      .catch((error: Error) => setLoadError(error.message));
  }, []);

  // A plan is only valid for the debts it was made from.
  const setPersona = (id: MemberId) => {
    setPersonaState(id);
    setPlan(null);
  };
  const addExpense = async (groupId: string, expense: NewExpense) => {
    const { group } = await api<{ group: Group }>(`groups/${encodeURIComponent(groupId)}/expenses`, {
      method: "POST",
      body: JSON.stringify({
        description: expense.description,
        payer_id: expense.payerId,
        amount_cents: expense.amountCents,
        shares: expense.shares.map((s) => ({ member_id: s.memberId, cents: s.cents })),
      }),
    });
    setGroups((current) => current?.map((g) => (g.id === groupId ? group : g)) ?? null);
    setPlan(null);
  };

  const reconcilePlan = async () => {
    if (!plan) return "unpaid";
    const result = await api<{ status: "paid"; group: Group } | { status: "unpaid" }>(
      `settlements/${encodeURIComponent(plan.intentId)}/reconcile`,
      { method: "POST" },
    );
    if (result.status === "paid") {
      const { group } = result;
      setGroups((current) => current?.map((g) => (g.id === group.id ? group : g)) ?? null);
      setPlan(null);
    }
    return result.status;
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
        return { member: persona, debts: debtsOf(groups ?? [], persona), plan };
      },
      planPayment: async ({ groupId, bankBalanceCents, reserveCents }) => {
        const result = await api<{ plan: PaymentPlan }>("settlement-plans", {
          method: "POST",
          body: JSON.stringify({
            group_id: groupId,
            payer_id: latest.current.persona,
            bank_balance_cents: bankBalanceCents,
            reserve_cents: reserveCents,
          }),
        }).then(
          ({ plan }): PlanResult => plan,
          (error: Error): PlanResult => ({ ok: false, reason: error.message }),
        );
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
    <StoreContext.Provider value={{ groups, loadError, persona, plan, setPersona, addExpense, reconcilePlan }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
