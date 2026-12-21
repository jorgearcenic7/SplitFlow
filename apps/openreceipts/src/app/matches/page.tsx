import Link from "next/link";
import { listMatches } from "@/lib/matches";
import { visitorDemo } from "@/lib/visitor";

// Matches change whenever one is proposed, so never serve a cached render.
export const dynamic = "force-dynamic";

const CONFIDENCE_STYLE = {
  high: "bg-emerald-100 text-emerald-900",
  medium: "bg-amber-100 text-amber-900",
};

export default async function MatchesPage() {
  const { db, sessionId } = await visitorDemo();
  const matches = await listMatches(db, sessionId);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Suggested matches</h1>
        <p className="text-slate-600">
          Receipts linked to a bank movement by reference and amount. A suggestion is not a reconciliation: it changes
          no balance and marks nothing as paid. Only you see your demo matches.
        </p>
      </header>
      {matches.length === 0 ? (
        <p className="text-slate-500">No suggested matches yet. Ask the assistant to match a receipt with a bank payment.</p>
      ) : (
        <table className="w-full rounded-xl bg-white text-sm shadow-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="p-3 font-medium">Receipt</th>
              <th className="p-3 font-medium">Bank reference</th>
              <th className="p-3 font-medium">Confidence</th>
              <th className="p-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => (
              <tr key={m.id} className="border-t border-stone-100">
                <td className="p-3">
                  <Link href={`/receipts/${m.receiptId}`} className="text-amber-800 hover:underline">
                    {m.receiptId}
                  </Link>
                </td>
                <td className="p-3">
                  <code>{m.bankTxRef}</code>
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 ${CONFIDENCE_STYLE[m.confidence]}`}>{m.confidence}</span>
                </td>
                <td className="p-3 text-slate-600">Suggested</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
