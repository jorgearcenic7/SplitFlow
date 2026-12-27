import { expect, it, vi } from "vitest";
// @ts-expect-error A public script without types.
import { guardPayments } from "../../public/payment-guard.js";

const plan = { intentId: "pi_1", bankRequest: "Pay SplitFlow payment intent pi_1.", expired: false };

interface Engine {
  runTurn: (text: string) => Promise<string>;
  requestConsent: (info: object, composition: object) => Promise<string>;
  actions: { execute: (actions: object[]) => Promise<string> };
  askVisitor: (run: () => unknown, composition: object) => unknown;
}

function guarded() {
  const askVisitor = vi.fn<Engine["askVisitor"]>((run) => run());
  const engine: Engine = {
    runTurn: async (text) => text,
    requestConsent: async () => "allow",
    actions: { execute: async () => "done" },
    askVisitor,
  };
  guardPayments(engine, async () => plan);
  return { engine, askVisitor };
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
  expect(await engine.actions.execute([{ entry: { availability: "bridge", effect: "irreversible" } }])).toBe("done");
  expect(askVisitor).toHaveBeenCalledWith(expect.any(Function), composition);
});
