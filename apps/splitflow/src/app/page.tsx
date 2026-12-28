import Link from "next/link";
import { primaryButton, secondaryButton } from "@/components/styles";
import { TOUR_HREF } from "@/lib/tour";

const STEPS = [
  { title: "Ask to pay", who: "You", text: "Say what to settle and how much to keep in the bank." },
  { title: "Allow the contact", who: "You", text: "Only the question is sent to Tessel Bank." },
  { title: "Get the payable amount", who: "Tessel Bank agent", text: "It says how much can be paid, never your balance." },
  { title: "Work out the plan", who: "SplitFlow code, not AI", text: "The smaller of what you owe and what can be paid." },
  { title: "Confirm the payment", who: "You, in the bank's window", text: "Nothing is paid until you confirm there." },
];

/** The demo's payment as the logo's coin: €50 of a €120 debt now, the rest later. */
function HeroCoin() {
  return (
    <svg role="img" aria-label="A €120 debt cut in two: €50 paid now and €70 later" viewBox="8 8 142 144" className="w-52 shrink-0 @3xl:w-60">
      <path d="M76 8a68 68 0 0 0 0 136z" className="fill-ink" />
      <path d="M82 16a68 68 0 0 1 0 136z" className="fill-gold" />
      <g textAnchor="middle">
        <text x="43" y="76" fontSize="21" className="fill-white font-semibold">€70</text>
        <text x="43" y="94" fontSize="13" className="fill-night-muted">later</text>
        <text x="113" y="84" fontSize="21" className="fill-ink font-semibold">€50</text>
        <text x="113" y="102" fontSize="13" className="fill-ink">now</text>
      </g>
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div data-landing className="flex flex-col gap-12">
      <section className="flex flex-col items-center gap-10 @2xl:flex-row @2xl:gap-8 lg:pt-6">
        <div className="flex grow flex-col items-start gap-5">
          <h1 className="text-[40px] leading-[1.06] font-semibold tracking-[-0.03em] text-balance @3xl:text-[50px]">
            Shared expenses, settled with your bank&rsquo;s agent
          </h1>
          <p className="max-w-[50ch] text-lg text-muted">
            SplitFlow checks what you can afford, keeps the balance you choose, and pays only after you confirm in Tessel Bank.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/groups/rome" className={primaryButton}>
              Open the demo
            </Link>
            <Link href={TOUR_HREF} className={secondaryButton}>
              Take the guided tour
            </Link>
          </div>
          <p className="text-sm text-muted">Synthetic people and money</p>
        </div>
        <HeroCoin />
      </section>

      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-xl font-semibold">
          How a payment works
        </h2>
        <ol className="mt-1.5 divide-y divide-line border-b border-line text-[15px]">
          {STEPS.map(({ title, who, text }) => (
            <li key={title} className="grid gap-x-4 py-3 @2xl:grid-cols-[11.5rem_11.5rem_minmax(0,1fr)]">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-brand">{who}</p>
              <p className="text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
