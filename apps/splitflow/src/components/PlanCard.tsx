import { formatCents } from "@splitflow/domain";
import { ArrowUpRight } from "lucide-react";
import type { PaymentPlan } from "@/lib/settlement";
import { SplitCoin } from "./SplitCoin";
import { card, primaryButton, secondaryButton } from "./styles";

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

/** The saved plan: how the amount to pay now was worked out, and what is left for later. */
export function PlanCard({
  plan,
  checking,
  assistantBusy,
  onSend,
  onVerify,
}: {
  plan: PaymentPlan;
  checking: boolean;
  assistantBusy: boolean;
  onSend: () => void;
  onVerify: () => void;
}) {
  const rows = [
    { label: `You owe ${plan.payToName}`, cents: plan.debtCents },
    { label: "Tessel Bank balance", cents: plan.bankBalanceCents },
    { label: "You asked to keep", cents: plan.reserveCents },
    { label: "You can pay now", cents: plan.paymentCents, result: true },
  ];

  return (
    <section className={`${card} flex flex-col items-center gap-6 @2xl:flex-row @2xl:gap-9`}>
      <SplitCoin nowCents={plan.paymentCents} laterCents={plan.remainingCents} />
      <div className="w-full grow">
        <div className="mb-1 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold">Payment plan</h2>
          <p className="text-sm text-muted">Valid until {time.format(new Date(plan.expiresAt))}</p>
        </div>
        <dl className="divide-y divide-line">
          {rows.map(({ label, cents, result }) => (
            <div key={label} className={`flex justify-between gap-3 py-2.5 ${result ? "font-bold" : ""}`}>
              <dt className={result ? "" : "text-muted"}>{label}</dt>
              <dd className="font-semibold">{formatCents(cents)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <button type="button" data-tour="send" onClick={onSend} disabled={assistantBusy} className={`${primaryButton} grow sm:grow-0`}>
            {assistantBusy ? "Assistant is working…" : "Send to Tessel Bank"}
            {!assistantBusy && <ArrowUpRight aria-hidden="true" className="size-4.5" />}
          </button>
          <button type="button" data-tour="verify" onClick={onVerify} disabled={checking} className={`${secondaryButton} grow sm:grow-0`}>
            {checking ? "Checking…" : "Verify payment"}
          </button>
        </div>
        <p className="mt-3 text-sm text-muted">Nothing is paid until you confirm in Tessel Bank&apos;s window.</p>
      </div>
    </section>
  );
}
