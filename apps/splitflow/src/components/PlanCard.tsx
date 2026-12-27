import { formatCents, type Cents } from "@splitflow/domain";
import { ArrowUpRight } from "lucide-react";
import type { PaymentPlan } from "@/lib/settlement";
import { darkCard, darkOutlineButton, mintButton } from "./styles";

interface Segment {
  label: string;
  cents: Cents;
  className: string;
}

/** An amount cut into parts. Both bars of a plan share one scale, so equal amounts have equal widths. */
function SplitBar({ title, cents, scaleCents, segments }: { title: string; cents: Cents; scaleCents: Cents; segments: Segment[] }) {
  const shown = segments.filter((s) => s.cents > 0);
  return (
    <div className="flex flex-col gap-2">
      <p className="flex justify-between text-[13px] text-night-muted">
        {title} <span className="font-semibold text-white tabular-nums">{formatCents(cents)}</span>
      </p>
      <div
        className="grid min-w-fit gap-0.75"
        style={{
          width: `${(cents / scaleCents) * 100}%`,
          gridTemplateColumns: shown.map((s) => `minmax(max-content, ${s.cents}fr)`).join(" "),
        }}
      >
        {shown.map((s) => (
          <p key={s.label} className={`flex h-13 flex-col justify-center rounded-xl px-3 text-xs ${s.className}`}>
            <span className="text-[15px] font-semibold tabular-nums">{formatCents(s.cents)}</span>
            {s.label}
          </p>
        ))}
      </div>
    </div>
  );
}

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

/** The saved plan: what is paid now, what is left for later and what stays in the bank. */
export function PlanCard({
  plan,
  checking,
  onSend,
  onVerify,
}: {
  plan: PaymentPlan;
  checking: boolean;
  onSend: () => void;
  onVerify: () => void;
}) {
  const { debtCents, paymentCents, remainingCents, bankBalanceCents } = plan;
  const scaleCents = Math.max(debtCents, bankBalanceCents);
  const payNow = { label: "Pay now", cents: paymentCents, className: "bg-mint text-mint-ink" };

  return (
    <section className={`${darkCard} flex flex-col gap-4`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Payment plan</h2>
        <p className="text-[13px] text-night-muted">Valid until {time.format(new Date(plan.expiresAt))}</p>
      </div>
      <SplitBar
        title={`You owe ${plan.payToName}`}
        cents={debtCents}
        scaleCents={scaleCents}
        segments={[payNow, { label: "Later", cents: remainingCents, className: "bg-peach text-peach-ink" }]}
      />
      <SplitBar
        title="Your OpenBank balance"
        cents={bankBalanceCents}
        scaleCents={scaleCents}
        segments={[payNow, { label: "You keep", cents: bankBalanceCents - paymentCents, className: "bg-night-line" }]}
      />
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={onSend} className={`${mintButton} grow`}>
          <ArrowUpRight aria-hidden="true" className="size-4.5" />
          Send to OpenBank
        </button>
        <button type="button" onClick={onVerify} disabled={checking} className={`${darkOutlineButton} grow`}>
          {checking ? "Checking…" : "Verify payment"}
        </button>
      </div>
      <p className="text-[13px] text-night-muted">Nothing is paid until you confirm in OpenBank&apos;s window.</p>
    </section>
  );
}
