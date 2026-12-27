import { expect, it, vi } from "vitest";
import { registerActions } from "../../public/bridge/bridge-actions.js";
import { ActionRegistry } from "../../public/runtime/actions.js";

const registry = new ActionRegistry();
const refs = {};
registerActions({
  register: (action) => (refs[action.name] = registry.register({ base: "https://bank.example", network: "tesselbank" }, action)),
});

const prepare = (name, args) => registry.prepare({ kind: "action", action: refs[name], arguments: args });

it.each([{ amountCents: 1 }, { reserveCents: 0 }, { payeeId: "mallory" }])("takes no amount or payee from a model: %o", (invented) => {
  const fetchSpy = vi.spyOn(globalThis, "fetch");
  expect(() => prepare("authorize_transfer", { intentId: "pi_demo-01", ...invented })).toThrow("Unexpected arguments");
  expect(prepare("authorize_transfer", { intentId: "pi_demo-01" })).toHaveLength(1);
  expect(fetchSpy).not.toHaveBeenCalled();
});

it("shares what can be paid but never the balance, and a transfer it confirms in its own window, with exact origins", () => {
  const shared = [...registry.entries.values()];
  expect(shared.map(({ name, effect, confirmsInWindow }) => [name, effect, confirmsInWindow])).toEqual([
    ["get_payable_amount", "read", false],
    ["list_transactions", "read", false],
    ["authorize_transfer", "irreversible", true],
  ]);
  expect(shared.flatMap((action) => action.callerOrigins)).not.toContain("*");
});
