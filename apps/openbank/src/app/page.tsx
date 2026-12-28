import { formatCents } from "@splitflow/domain";
import { AccountTabs } from "@/components/AccountTabs";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { Statement } from "@/components/Statement";
import { DEMO_PAYER_MEMBER } from "@/db/seed";
import { statementLines } from "@/lib/statement";
import { getBank } from "@/lib/visitor";

// Balances change with every transfer, so never serve a cached render.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const bank = await getBank();
  const accounts = await bank.listStatements();
  const payerFirst = [...accounts].sort((a, b) => Number(isPayer(b)) - Number(isPayer(a)));

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(24rem,33.4vw,30rem)]">
      <div>
        <Header>
          <form method="post" action="/api/v1/demo/reset">
            <button type="submit" className="min-h-11 rounded-xs border border-control px-4 text-sm font-semibold whitespace-nowrap hover:bg-mint">
              Reset demo
            </button>
          </form>
        </Header>
        <main className="px-4 pt-5 pb-32 sm:px-10 lg:px-16 lg:pt-10 lg:pb-12">
          <h1 className="display mb-3 text-2xl sm:text-3xl">Accounts</h1>
          <AccountTabs
            accounts={payerFirst.map((account) => ({
              id: account.id,
              holder: account.holder,
              balance: formatCents(account.balanceCents),
              statement: <Statement account={account} lines={statementLines(account, accounts)} />,
            }))}
          />
        </main>
      </div>
      <Assistant />
    </div>
  );
}

const isPayer = (account: { splitflowMemberId: string }) => account.splitflowMemberId === DEMO_PAYER_MEMBER;
