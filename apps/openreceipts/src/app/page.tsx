import { formatCents } from "@splitflow/domain";
import Link from "next/link";
import { DEMO_RECEIPTS } from "@/lib/receipts";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold">Your receipts</h1>
        <p className="text-slate-600">
          Itemized receipts that apps like SplitFlow can read, line by line, with your consent.{" "}
          <strong>All merchants, receipts and payments here are synthetic demo data.</strong>
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {DEMO_RECEIPTS.map((r) => (
          <li key={r.receiptId}>
            <Link
              href={`/receipts/${r.receiptId}`}
              className="flex items-center justify-between gap-4 rounded-xl bg-white p-4 shadow-sm hover:bg-amber-50"
            >
              <span>
                <span className="font-semibold">{r.merchant}</span>
                <span className="block text-sm text-slate-500">
                  {r.receiptId} · {r.lines.length} items
                </span>
              </span>
              <span className="font-semibold tabular-nums">{formatCents(r.totalCents)}</span>
            </Link>
          </li>
        ))}
      </ul>

    </main>
  );
}
