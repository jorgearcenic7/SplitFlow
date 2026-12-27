import { formatCents } from "@splitflow/domain";
import { AccountCard } from "@/components/AccountCard";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { DEMO_PAYER_MEMBER } from "@/db/seed";
import { statementLines } from "@/lib/statement";
import { getBank } from "@/lib/visitor";
import { TILE_CENTS } from "../../public/bridge/tiles.js";

// Balances change with every transfer, so never serve a cached render.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const bank = await getBank();
  const accounts = await bank.listStatements();
  const payerFirst = [...accounts].sort((a, b) => Number(isPayer(b)) - Number(isPayer(a)));

  return (
    <>
      <Header>
        <form method="post" action="/api/v1/demo/reset" className="ml-auto sm:ml-0">
          <button type="submit" className="min-h-11 border border-pine-muted px-4 text-sm font-semibold hover:bg-glaze-dark">
            Reset demo
          </button>
        </form>
      </Header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="display text-3xl">Demo accounts</h1>
        <p className="mt-1 mb-5 text-muted">Each tile is {formatCents(TILE_CENTS)}. Only you see these balances.</p>
        <div className="grid gap-1 md:grid-cols-2 lg:grid-cols-3">
          {payerFirst.map((account) => (
            <AccountCard key={account.id} account={account} lines={statementLines(account, accounts)} tone={isPayer(account) ? "pine" : "mint"} />
          ))}
        </div>
        <Assistant />
      </main>
    </>
  );
}

const isPayer = (account: { splitflowMemberId: string }) => account.splitflowMemberId === DEMO_PAYER_MEMBER;
