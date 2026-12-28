import { z } from "zod";
import type { NewExpense } from "./groups";
import { centsField } from "./http";

/** ISO dates allow the year 0000, which Postgres cannot save. */
const FIRST_DATE = "0001-01-01";

const today = () => new Date().toISOString().slice(0, 10);

const Body = z.object({
  description: z.string().trim().min(1).max(120),
  date: z.iso.date().refine((date) => date >= FIRST_DATE).default(today),
  payer_id: z.string().min(1).max(40),
  amount_cents: centsField,
  shares: z.array(z.object({ member_id: z.string().min(1).max(40), cents: centsField })).min(1).max(50),
});

/** The expense in a request's body, or null when it is not one. */
export async function readExpense(request: Request): Promise<NewExpense | null> {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return null;
  const { description, date, payer_id, amount_cents, shares } = body.data;
  return {
    description,
    date,
    payerId: payer_id,
    amountCents: amount_cents,
    shares: shares.map((s) => ({ memberId: s.member_id, cents: s.cents })),
  };
}
