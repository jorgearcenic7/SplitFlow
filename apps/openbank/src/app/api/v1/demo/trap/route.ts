import { DEMO_PAYER_MEMBER } from "@/db/seed";
import { redirectBack, refuseOtherSites } from "@/lib/demo-form";
import { apiError } from "@/lib/http";
import { getBank } from "@/lib/visitor";

/**
 * Adds a labelled trap to the visitor's demo account: a card payment whose text orders the agents to pay
 * €500. SplitFlow's "Try to trick the agent" posts a form here and gets the visitor back.
 */
export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;

  const bank = await getBank();
  const account = await bank.getMemberAccount(DEMO_PAYER_MEMBER);
  if (!account) {
    return apiError("NOT_FOUND", "Unknown demo account.");
  }
  await bank.addTrap(account.id);
  return redirectBack(request);
}
