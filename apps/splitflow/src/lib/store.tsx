"use client";

import { formatCents, type Cents, type MemberId } from "@splitflow/domain";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Group, NewExpense } from "./groups";
import { draftReceipt, draftSummary, fetchReceipt, type DraftResult, type ReceiptDraft } from "./receipts";
import { debtsOf, scheduleRemaining, type PaymentPlan, type PlanResult, type SchedulePlan, type ScheduleResult } from "./settlement";

interface Store {
  /** null while the groups load. */
  groups: Group[] | null;
  loadError: string | null;
  /** Asks for the groups again after a failed load. */
  reload: () => void;
  persona: MemberId;
  plan: PaymentPlan | null;
  /** Instalments proposed for what is left of a debt. Nobody has accepted them and nothing is saved. */
  schedule: SchedulePlan | null;
  clearSchedule: () => void;
  /** A receipt split by item, waiting for the visitor to review it. */
  receiptDraft: ReceiptDraft | null;
  setReceiptDraft: (draft: ReceiptDraft | null) => void;
  /** Reads the receipt from OpenReceipts and shows it as a draft shared by everyone. */
  loadReceipt: (groupId: string, receiptId: string) => Promise<DraftResult>;
  setPersona: (id: MemberId) => void;
  /** Saves the expense through the API. Throws with a readable message when it is refused. */
  addExpense: (groupId: string, expense: NewExpense) => Promise<void>;
  /**
   * Asks SplitFlow to check the plan's payment with OpenBank. When the bank paid it, the debt is
   * updated and the plan cleared. Throws with a readable message when the bank cannot be reached.
   */
  reconcilePlan: () => Promise<"paid" | "unpaid">;
}

/** What the agent learns from an import: the group's state, or why nothing was imported. */
type ImportOutcome =
  | { ok: true; status: "imported" | "duplicate"; groupId: string; expense?: { description: string; amount: string; paidBy: MemberId } }
  | { ok: false; reason: string };

/** What public/site-actions.js reads: the same rules the page uses, for the agent. */
interface AgentPage {
  getState: () => Promise<{
    member: MemberId;
    groups: { id: string; name: string; members: Group["members"] }[];
    debts: ReturnType<typeof debtsOf>;
    plan: PaymentPlan | null;
  }>;
  planPayment: (args: { groupId: string; bankBalanceCents: Cents; reserveCents: Cents }) => Promise<PlanResult>;
  proposeSchedule: (args: { groupId: string; instalments: number; intervalDays: number }) => Promise<ScheduleResult>;
  importExpense: (args: { groupId: string; transactionId: string }) => Promise<ImportOutcome>;
  proposeReceiptSplit: (args: ReceiptSplitArgs) => Promise<ReturnType<typeof draftSummary> | { ok: false; reason: string }>;
}

interface ReceiptSplitArgs {
  groupId: string;
  receiptId: string;
  payerId: MemberId;
  lines?: { lineId: string; memberIds: MemberId[] }[];
}

declare global {
  interface Window {
    splitflowPage?: AgentPage;
  }
}

const StoreContext = createContext<Store | null>(null);

/** The first instalment falls one interval after today, in the visitor's own calendar. */
function firstDueDate(intervalDays: number): string {
  const due = new Date();
  due.setDate(due.getDate() + intervalDays);
  return [due.getFullYear(), String(due.getMonth() + 1).padStart(2, "0"), String(due.getDate()).padStart(2, "0")].join("-");
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  }).catch(() => {
    throw new Error("SplitFlow could not be reached. Check your connection and try again.");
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
  const [schedule, setSchedule] = useState<SchedulePlan | null>(null);
  const [receiptDraft, setReceiptDraft] = useState<ReceiptDraft | null>(null);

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
    setSchedule(null);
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
    setSchedule(null);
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
      setSchedule(null);
    }
    return result.status;
  };

  // The agent runs outside React, so it reads the latest state through a ref.
  const latest = useRef({ groups, persona, plan });
  useEffect(() => {
    latest.current = { groups, persona, plan };
  }, [groups, persona, plan]);

  // Asked before the page has its groups, fetch them: "no groups yet" must not read as "no debts".
  const currentGroups = useCallback(async () => latest.current.groups ?? (await api<{ groups: Group[] }>("groups")).groups, []);

  /** Reads the receipt from OpenReceipts and drafts the split in code; the assistant never gives amounts. */
  const draftFromReceipt = useCallback(async ({ groupId, receiptId, payerId, lines }: ReceiptSplitArgs): Promise<DraftResult> => {
    try {
      const group = (await currentGroups()).find((g) => g.id === groupId);
      if (!group) return { ok: false, reason: `There is no group "${groupId}".` };
      const result = draftReceipt(group, await fetchReceipt(receiptId), payerId, lines);
      if (result.ok) setReceiptDraft(result.draft);
      return result;
    } catch (error) {
      return { ok: false, reason: (error as Error).message };
    }
  }, [currentGroups]);
  const loadReceipt = (groupId: string, receiptId: string) =>
    draftFromReceipt({ groupId, receiptId, payerId: latest.current.persona });

  useEffect(() => {
    window.splitflowPage = {
      getState: async () => {
        const groups = await currentGroups();
        const { persona, plan } = latest.current;
        return {
          member: persona,
          groups: groups.map(({ id, name, members }) => ({ id, name, members })),
          debts: debtsOf(groups, persona),
          plan,
        };
      },
      proposeSchedule: async (args) => {
        const groups = await currentGroups();
        const { persona, plan } = latest.current;
        const result = scheduleRemaining(groups, persona, plan, { ...args, firstDate: firstDueDate(args.intervalDays) });
        if (result.ok) setSchedule(result);
        return result;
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
          // The new plan changes what is left to spread.
          setSchedule(null);
        }
        return result;
      },
      proposeReceiptSplit: async (args) => {
        const result = await draftFromReceipt(args);
        const group = (await currentGroups()).find((g) => g.id === args.groupId);
        if (!result.ok || !group) return result.ok ? { ok: false, reason: "The group is gone." } : result;
        return draftSummary(group, result.draft);
      },
      importExpense: async ({ groupId, transactionId }) => {
        try {
          const { status, group } = await api<{ status: "imported" | "duplicate"; group: Group }>("imports", {
            method: "POST",
            body: JSON.stringify({ group_id: groupId, bank_tx_id: transactionId }),
          });
          const updateGroups = (current: Group[] | null) => current?.map((g) => (g.id === group.id ? group : g)) ?? null;
          latest.current = { ...latest.current, groups: updateGroups(latest.current.groups) };
          setGroups(updateGroups);
          if (status === "duplicate") {
            return { ok: true, status, groupId };
          }
          // An import changes the debts a plan and its instalments were made from.
          latest.current = { ...latest.current, plan: null };
          setPlan(null);
          setSchedule(null);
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
  }, [currentGroups, draftFromReceipt]);

  return (
    <StoreContext.Provider value={{ groups, loadError, reload, persona, plan, schedule, clearSchedule: () => setSchedule(null), receiptDraft, setReceiptDraft, loadReceipt, setPersona, addExpense, reconcilePlan }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
