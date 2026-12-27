import { formatCents } from "@splitflow/domain";
import { Assistant } from "@/components/Assistant";
import { getBank } from "@/lib/visitor";

// Balances change with every transfer, so never serve a cached render.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const bank = await getBank();
  const accounts = await Promise.all(
    (await bank.listAccounts()).map(async (account) => ({
      ...account,
      entries: await bank.listEntries(account.id),
      cardPayments: await bank.listCardTransactions(account.id),
    })),
  );

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold">OpenBank</h1>
        <p className="text-slate-600">
          A simulated bank. <strong>All accounts, people and money here are synthetic demo data.</strong> Only you see
          your demo balances.
        </p>
        <form method="post" action="/api/v1/demo/reset">
          <button type="submit" className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-700 hover:bg-slate-100">
            Reset demo
          </button>
        </form>
      </header>

      {accounts.map((account) => {
        const { entries, cardPayments } = account;
        return (
          <section key={account.id} aria-labelledby={`${account.id}-title`} className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id={`${account.id}-title`} className="text-xl font-semibold">
                {account.holder}
              </h2>
              <p className="text-2xl font-bold tabular-nums">{formatCents(account.balanceCents)}</p>
            </div>
            <p className="text-sm text-slate-500">Account {account.id}</p>

            {entries.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No transactions yet.</p>
            ) : (
              <table className="mt-4 w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr>
                    <th className="py-1 font-medium">Date</th>
                    <th className="py-1 font-medium">Reference</th>
                    <th className="py-1 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id} className="border-t border-slate-100">
                      <td className="py-1">{entry.createdAt.toLocaleString("en-IE")}</td>
                      <td className="py-1">{entry.intentId}</td>
                      <td className="py-1 text-right tabular-nums">{formatCents(entry.amountCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {cardPayments.length > 0 && (
              <>
                <h3 className="mt-6 font-semibold">Card payments</h3>
                <table className="mt-2 w-full text-sm">
                  <thead className="text-left text-slate-500">
                    <tr>
                      <th className="py-1 font-medium">Date</th>
                      <th className="py-1 font-medium">Description</th>
                      <th className="py-1 font-medium">Transaction</th>
                      <th className="py-1 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cardPayments.map((payment) => (
                      <tr key={payment.id} className="border-t border-slate-100">
                        <td className="py-1">{payment.bookedAt.toLocaleDateString("en-IE")}</td>
                        <td className="py-1">{payment.description}</td>
                        <td className="py-1 text-slate-500">{payment.id}</td>
                        <td className="py-1 text-right tabular-nums">{formatCents(-payment.amountCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>
        );
      })}

      <Assistant />
    </main>
  );
}
