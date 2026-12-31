import { expect, it, vi } from "vitest";
// @ts-expect-error A public script without types.
import { guardPayments } from "../../public/payment-guard.js";

const plan = { intentId: "pi_1", bankRequest: "Pay SplitFlow payment intent pi_1.", expired: false };

const receipts = [{ status: "succeeded", result: { payableCents: 5000, reserveCents: 3000 } }];

interface Engine {
  runTurn: (text: string) => Promise<string>;
  requestConsent: (info: object, composition: object) => Promise<string>;
  actions: { execute: (actions: object[]) => Promise<object[]> };
  askVisitor: (run: () => unknown, composition: object) => unknown;
}

function guarded(answer: object[] = receipts) {
  const askVisitor = vi.fn<Engine["askVisitor"]>((run) => run());
  const engine: Engine = {
    runTurn: async (text) => text,
    requestConsent: async () => "allow",
    actions: { execute: async () => answer },
    askVisitor,
  };
  const setPayable = vi.fn();
  const onSeparateDemo = vi.fn();
  guardPayments(engine, async () => plan, setPayable, onSeparateDemo);
  return { engine, askVisitor, setPayable, onSeparateDemo };
}

it("tells the model what to send only when the visitor asks to pay the plan", async () => {
  const { engine } = guarded();
  expect(await engine.runTurn("Pay the planned payment with Tessel Bank.")).toContain(`"${plan.bankRequest}"`);
  expect(await engine.runTurn("Pay my debt keeping 20 euros")).toBe("Pay my debt keeping 20 euros");
});

it("leaves the choice to the visitor after two refusals", async () => {
  const { engine } = guarded();
  await engine.runTurn("Pay it");
  const ask = () => engine.requestConsent({ requestText: "What is the balance?" }, {});
  await expect(ask()).rejects.toThrow("Nothing was sent");
  await expect(ask()).rejects.toThrow("Nothing was sent");
  expect(await ask()).toBe("allow");
});

it("stops the agents' clock while the visitor is in the bank's window, but not for a read", async () => {
  const { engine, askVisitor } = guarded();
  const composition = {};
  await engine.requestConsent({ requestText: plan.bankRequest }, composition);
  await engine.actions.execute([{ entry: { availability: "bridge", effect: "read" } }]);
  expect(askVisitor).not.toHaveBeenCalled();
  expect(await engine.actions.execute([{ entry: { availability: "bridge", effect: "irreversible" } }])).toBe(receipts);
  expect(askVisitor).toHaveBeenCalledWith(expect.any(Function), composition);
});

it("takes what can be paid only from the bank's own answer, for one message", async () => {
  const { engine, setPayable } = guarded();
  await engine.runTurn("Plan my payment");
  expect(setPayable).toHaveBeenLastCalledWith(null);
  await engine.actions.execute([{ entry: { name: "get_payable_amount", availability: "local-only", effect: "read" } }]);
  expect(setPayable).toHaveBeenCalledTimes(1);
  await engine.actions.execute([{ entry: { name: "get_payable_amount", availability: "bridge", effect: "read" } }]);
  expect(setPayable).toHaveBeenLastCalledWith(receipts[0]!.result);
});

it("says when the bank answers from a copy of the demo that its own window does not share", async () => {
  const read = [{ entry: { name: "list_transactions", availability: "bridge", effect: "read" } }];
  const { engine, onSeparateDemo } = guarded();
  await engine.actions.execute(read);
  expect(onSeparateDemo).not.toHaveBeenCalled();
  const blocked = guarded([{ status: "succeeded", result: { separateDemo: true } }]);
  await blocked.engine.actions.execute(read);
  expect(blocked.onSeparateDemo).toHaveBeenCalledOnce();
});

it("sends the model to the bank, not the visitor to a dialog, when it plans before the bank has answered", async () => {
  const { engine } = guarded();
  const planIt = () => engine.actions.execute([{ entry: { name: "plan_payment", availability: "local-only", effect: "irreversible" } }]);
  await engine.runTurn("Pay what I owe, but keep €30 in my bank");
  await expect(planIt()).rejects.toThrow("ask it that first");
  await engine.actions.execute([{ entry: { name: "get_payable_amount", availability: "bridge", effect: "read" } }]);
  expect(await planIt()).toBe(receipts);
  await engine.runTurn("Plan it again");
  await expect(planIt()).rejects.toThrow("Nothing was planned");
});

it.each([
  ["Plan my payment, keeping 30 euros in the bank.", true],
  ["Plan my payment, keeping 30.50 euros in the bank.", false],
  ["Plan my payment, keeping 100 euros in the bank.", false],
  ["Liquida el viaje sin bajar de 30 €", true],
])("ignores an answer for another reserve than the visitor typed: \"%s\"", async (message, accepted) => {
  const { engine, setPayable } = guarded();
  await engine.runTurn(message);
  await engine.actions.execute([{ entry: { name: "get_payable_amount", availability: "bridge", effect: "read" } }]);
  expect(setPayable).toHaveBeenCalledTimes(accepted ? 2 : 1);
});
