import { Bank } from "./bank";

/** Synthetic demo accounts for the Rome trip scenario. No real people or money. */
export const DEMO_PAYER_ID = "acc_mario";
export const DEMO_PAYEE_ID = "acc_jorge";

function seed(): Bank {
  return new Bank([
    { id: DEMO_PAYER_ID, holder: "Mario (demo)", balanceCents: 8000 },
    { id: DEMO_PAYEE_ID, holder: "Jorge (demo)", balanceCents: 25000 },
  ]);
}

// Kept on globalThis so Next.js hot reload in development does not reset the balances.
const holder = globalThis as typeof globalThis & { openbankDemo?: Bank };

export function demoBank(): Bank {
  holder.openbankDemo ??= seed();
  return holder.openbankDemo;
}
