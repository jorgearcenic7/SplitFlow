import { formatCents } from "@splitflow/domain";
import { ArrowUpRight } from "lucide-react";
import { planValidUntil, type PaymentPlan } from "@/lib/settlement";
import { SplitCoin } from "./SplitCoin";
import { card, primaryButton, secondaryButton } from "./styles";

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
    { label: "You asked to keep", cents: plan.reserveCents },
    { label: "Tessel Bank says you can pay now", cents: plan.paymentCents, result: true },
  ];

  return (
    <section className={`${card} col-span-full flex flex-col gap-4`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-semibold">Payment plan</h2>
        <p className="text-sm text-muted">Valid until {planValidUntil(plan)}</p>
      </div>
      <div className="flex flex-col items-center gap-4 @xl:flex-row @xl:gap-7">
        <SplitCoin nowCents={plan.paymentCents} laterCents={plan.remainingCents} />
        <dl className="w-full grow divide-y divide-line">
          {rows.map(({ label, cents, result }) => (
            <div key={label} className={`flex justify-between gap-3 py-2.5 ${result ? "font-semibold" : "text-[15px]"}`}>
              <dt>{label}</dt>
              <dd className={result ? "" : "font-medium"}>{formatCents(cents)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-tour="send" onClick={onSend} disabled={assistantBusy} className={`${primaryButton} grow @lg:grow-0`}>
          {assistantBusy ? "Assistant is working…" : "Send to Tessel Bank"}
          {!assistantBusy && <ArrowUpRight aria-hidden="true" className="size-4.5" />}
        </button>
        <button type="button" data-tour="verify" onClick={onVerify} disabled={checking} className={`${secondaryButton} grow @lg:grow-0`}>
          {checking ? "Checking…" : "Verify payment"}
        </button>
      </div>
      <p className="text-sm text-muted">Tessel Bank did not share your balance, only this amount. Nothing is paid until you confirm in its window.</p>
    </section>
  );
}
