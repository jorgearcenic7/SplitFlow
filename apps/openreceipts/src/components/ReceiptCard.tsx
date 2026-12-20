import { formatCents } from "@splitflow/domain";
import type { Receipt } from "@/lib/receipts";

const dateTime = new Intl.DateTimeFormat("en-IE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Rome" });

/** A receipt as printed: lines with quantities and totals, and the card payment. */
export function ReceiptCard({ receipt }: { receipt: Receipt }) {
  return (
    <article className="rounded-xl bg-white p-6 shadow-sm" aria-labelledby={`${receipt.receiptId}-title`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`${receipt.receiptId}-title`} className="text-xl font-semibold">
          {receipt.merchant}
        </h2>
        <p className="text-sm text-slate-500">
          {receipt.city} · {dateTime.format(new Date(receipt.purchasedAt))}
        </p>
      </div>
      <p className="text-sm text-slate-500">Receipt {receipt.receiptId}</p>
      <table className="mt-4 w-full text-sm">
        <thead className="text-left text-slate-500">
          <tr>
            <th className="py-1 font-medium">Item</th>
            <th className="py-1 text-right font-medium">Qty</th>
            <th className="py-1 text-right font-medium">Price</th>
            <th className="py-1 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {receipt.lines.map((l) => (
            <tr key={l.lineId} className="border-t border-stone-100">
              <td className="py-1">{l.description}</td>
              <td className="py-1 text-right tabular-nums">{l.quantity}</td>
              <td className="py-1 text-right tabular-nums">{formatCents(l.unitPriceCents)}</td>
              <td className="py-1 text-right tabular-nums">{formatCents(l.lineTotalCents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-stone-300 font-semibold">
            <td className="py-1" colSpan={3}>
              Total
            </td>
            <td className="py-1 text-right tabular-nums">{formatCents(receipt.totalCents)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-3 text-sm text-slate-600">
        Paid by card at {receipt.payment.bank}, reference <code>{receipt.payment.bankTxRef}</code>.
      </p>
    </article>
  );
}
