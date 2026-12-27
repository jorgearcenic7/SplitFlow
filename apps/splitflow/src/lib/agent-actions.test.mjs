import { expect, it } from "vitest";
import { ActionRegistry } from "../../public/runtime/actions.js";
import { registerActions } from "../../public/site-actions.js";

const registry = new ActionRegistry();
const refs = {};
registerActions({
  register: (action) => (refs[action.name] = registry.register({ base: "https://splitflow.example", network: "splitflow" }, action)),
});

const prepare = (name, args) => registry.prepare({ kind: "action", action: refs[name], arguments: args });

const importArgs = { groupId: "rome", transactionId: "tx_1234" };
const planArgs = { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 };

it.each([
  ["import_expense", { ...importArgs, amountCents: 1 }],
  ["import_expense", { ...importArgs, description: "Free taxi" }],
  ["plan_payment", { ...planArgs, paymentCents: 12000 }],
  ["plan_payment", { ...planArgs, bankBalanceCents: 80.5 }],
  ["plan_payment", { ...planArgs, reserveCents: -1 }],
])("%s refuses amounts a model made up: %o", (name, args) => {
  expect(() => prepare(name, args)).toThrow(/^(Unexpected|Invalid) arguments/);
});

it("accepts the arguments the actions document", () => {
  expect(prepare("import_expense", importArgs)).toHaveLength(1);
  expect(prepare("plan_payment", planArgs)).toHaveLength(1);
});
