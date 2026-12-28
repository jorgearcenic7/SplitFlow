"use client";

import { formatCents, type MemberId } from "@splitflow/domain";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useActivityLog, type ActivityLog } from "./activity-log";
import { api } from "./api";
import { NOT_ASKED, reviewAction, type ActionReview, type ReviewedAction } from "./action-review";
import { agentPlan, agentState, groupReport, type AgentPlan, type AgentState, type GroupReport } from "./agent-view";
import type { Group, NewExpense } from "./groups";
import type { Payable, PaymentPlan, PlanResult } from "./settlement";

interface Store {
  /** null while the groups load. */
  groups: Group[] | null;
  loadError: string | null;
  /** Asks for the groups again after a failed load. */
  reload: () => void;
  persona: MemberId;
  plan: PaymentPlan | null;
  /** What the agents, our code, the bank and the visitor did. */
  activity: ActivityLog;
  setPersona: (id: MemberId) => void;
  /** Saves the expense through the API. Throws with a readable message when it is refused. */
  addExpense: (groupId: string, expense: NewExpense) => Promise<void>;
  updateExpense: (groupId: string, expenseId: string, expense: NewExpense) => Promise<void>;
  deleteExpense: (groupId: string, expenseId: string) => Promise<void>;
  /** Creates an empty group and returns its id. */
  createGroup: (name: string, memberIds: MemberId[]) => Promise<string>;
  /**
   * Asks SplitFlow to check the plan's payment with Tessel Bank. When the bank paid it, the debt is
   * updated and the plan cleared. Throws with a readable message when the bank cannot be reached.
   */
  reconcilePlan: () => Promise<"paid" | "unpaid">;
}

/** What the agent learns from an import: the group's state, or why nothing was imported. */
type ImportOutcome =
  | { ok: true; status: "imported" | "duplicate"; groupId: string; expense?: { description: string; amount: string; paidBy: MemberId } }
  | { ok: false; reason: string };

/** What public/site-actions.js and public/confirm-dialog.js read: the same rules the page uses, for the agent. */
interface AgentPage {
  getState: () => Promise<AgentState>;
  getGroup: (args: { groupId: string }) => Promise<GroupReport>;
  /** What Tessel Bank answered in this message, from public/payment-guard.js. */
  setPayable: (payable: Payable | null) => void;
  planPayment: (args: { groupId: string }) => Promise<AgentPlan | { ok: false; reason: string }>;
  importExpense: (args: { groupId: string; transactionId: string }) => Promise<ImportOutcome>;
  reviewAction: (item: ReviewedAction) => Promise<ActionReview | null>;
}

declare global {
  interface Window {
    splitflowPage?: AgentPage;
  }
}

const StoreContext = createContext<Store | null>(null);

/** A state update that puts a group's new version in place of the old one. */
const withGroup = (updated: Group) => (groups: Group[] | null) => groups?.map((g) => (g.id === updated.id ? updated : g)) ?? null;

/** The groups with the payments the bank confirmed, unless the page already has a newer version. */
const withPaidGroups = (groups: Group[] | null, paid: Group[]) =>
  groups?.map((g) => paid.find((p) => p.id === g.id && p.version > g.version) ?? g) ?? null;

/** A payment changes the debts the group's plan was made from. */
const withoutPaidPlan = (plan: PaymentPlan | null, paid: Group[]) => (paid.some((g) => g.id === plan?.groupId) ? null : plan);

/** Demo state: groups come from the SplitFlow API; the persona and plan live in the page. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [persona, setPersonaState] = useState<MemberId>("mario");
  const [plan, setPlan] = useState<PaymentPlan | null>(null);
  const activity = useActivityLog(groups, plan);

  const load = useCallback(() => {
    api<{ groups: Group[] }>("groups")
      .then((body) => setGroups(body.groups))
      .catch((error: Error) => setLoadError(error.message));
  }, []);
  useEffect(load, [load]);
  const reload = () => {
    setLoadError(null);
    load();
  };

  // A plan is only valid for the debts it was made from.
  const setPersona = (id: MemberId) => {
    setPersonaState(id);
    setPlan(null);
    void settlePaid();
  };
  const changeExpenses = async (method: "POST" | "PUT" | "DELETE", groupId: string, expenseId?: string, expense?: NewExpense) => {
    const path = ["groups", groupId, "expenses", ...(expenseId ? [expenseId] : [])].map(encodeURIComponent).join("/");
    const { group } = await api<{ group: Group }>(path, {
      method,
      body: expense && JSON.stringify({
        description: expense.description,
        date: expense.date,
        payer_id: expense.payerId,
        amount_cents: expense.amountCents,
        shares: expense.shares.map((s) => ({ member_id: s.memberId, cents: s.cents })),
      }),
    });
    setGroups(withGroup(group));
    setPlan(null);
    void settlePaid();
  };
  const addExpense: Store["addExpense"] = (groupId, expense) => changeExpenses("POST", groupId, undefined, expense);
  const updateExpense: Store["updateExpense"] = (groupId, expenseId, expense) => changeExpenses("PUT", groupId, expenseId, expense);
  const deleteExpense: Store["deleteExpense"] = (groupId, expenseId) => changeExpenses("DELETE", groupId, expenseId);

  const createGroup: Store["createGroup"] = async (name, memberIds) => {
    const { group } = await api<{ group: Group }>("groups", { method: "POST", body: JSON.stringify({ name, member_ids: memberIds }) });
    setGroups((groups) => [...(groups ?? []), group]);
    return group.id;
  };

  const reconcilePlan = async () => {
    if (!plan) return "unpaid";
    const result = await api<{ status: "paid"; group: Group } | { status: "unpaid" }>(
      `settlements/${encodeURIComponent(plan.intentId)}/reconcile`,
      { method: "POST" },
    );
    if (result.status === "paid") {
      setGroups(withGroup(result.group));
      setPlan(null);
    }
    return result.status;
  };

  /**
   * Settles payments the visitor made but never verified: the page forgets a plan when it reloads or the debts change,
   * and the debt would stay as if nothing was paid. Returns the groups that changed. Never throws, because SplitFlow checks
   * again before it plans.
   */
  const settlePaid = useCallback(async () => {
    const { groups: paid } = await api<{ groups: Group[] }>("settlements/reconcile", { method: "POST" }).catch(() => ({ groups: [] }));
    if (paid.length > 0) {
      setGroups((groups) => withPaidGroups(groups, paid));
      setPlan((plan) => withoutPaidPlan(plan, paid));
    }
    return paid;
  }, []);

  const loaded = groups !== null;
  useEffect(() => {
    if (loaded) void settlePaid();
  }, [loaded, settlePaid]);

  // The agent runs outside React, so it reads the latest state through a ref.
  const latest = useRef({ groups, persona, plan });
  useEffect(() => {
    latest.current = { groups, persona, plan };
  }, [groups, persona, plan]);

  const payable = useRef<Payable | null>(null);

  useEffect(() => {
    // Asked before the page has its groups, fetch them: "no groups yet" must not read as "no debts".
    const loadedGroups = async () => latest.current.groups ?? (await api<{ groups: Group[] }>("groups")).groups;

    window.splitflowPage = {
      getState: async () => {
        const paid = await settlePaid();
        const { groups: known, plan } = latest.current;
        latest.current = { ...latest.current, groups: withPaidGroups(known, paid), plan: withoutPaidPlan(plan, paid) };
        const groups = await loadedGroups();
        return agentState(groups, latest.current.persona, latest.current.plan);
      },
      getGroup: async ({ groupId }) => groupReport(await loadedGroups(), latest.current.persona, groupId),
      reviewAction: async (item) => reviewAction(item, await loadedGroups(), latest.current.persona, payable.current),
      setPayable: (answer) => {
        payable.current = answer;
      },
      planPayment: async ({ groupId }) => {
        if (!payable.current) return NOT_ASKED;
        const { payableCents, reserveCents } = payable.current;
        const result = await api<{ plan: PaymentPlan }>("settlement-plans", {
          method: "POST",
          body: JSON.stringify({
            group_id: groupId,
            payer_id: latest.current.persona,
            payable_cents: payableCents,
            reserve_cents: reserveCents,
          }),
        }).then(
          ({ plan }): PlanResult => plan,
          (error: Error): PlanResult => ({ ok: false, reason: error.message }),
        );
        if (result.ok) {
          latest.current = { ...latest.current, plan: result };
          setPlan(result);
          return agentPlan(result);
        }
        return result;
      },
      importExpense: async ({ groupId, transactionId }) => {
        try {
          const { status, group } = await api<{ status: "imported" | "duplicate"; group: Group }>("imports", {
            method: "POST",
            body: JSON.stringify({ group_id: groupId, bank_tx_id: transactionId }),
          });
          latest.current = { ...latest.current, groups: withGroup(group)(latest.current.groups) };
          setGroups(withGroup(group));
          if (status === "duplicate") {
            return { ok: true, status, groupId };
          }
          // An import changes the debts a plan was made from.
          latest.current = { ...latest.current, plan: null };
          setPlan(null);
          void settlePaid();
          const expense = group.expenses.find((e) => e.bankTxId === transactionId);
          return {
            ok: true,
            status,
            groupId,
            expense: expense && { description: expense.description, amount: formatCents(expense.amountCents), paidBy: expense.payerId },
          };
        } catch (error) {
          return { ok: false, reason: (error as Error).message };
        }
      },
    };
    return () => {
      delete window.splitflowPage;
    };
  }, [settlePaid]);

  return (
    <StoreContext.Provider
      value={{ groups, loadError, reload, persona, plan, activity, setPersona, addExpense, updateExpense, deleteExpense, createGroup, reconcilePlan }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
