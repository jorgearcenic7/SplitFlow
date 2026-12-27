import { Check, Equal, Landmark, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { primaryButton, secondaryButton } from "@/components/styles";
import { TOUR_HREF } from "@/lib/tour";

const STEPS: { icon: LucideIcon; who: string; title: string; text: string }[] = [
  { icon: Check, who: "You", title: "Ask to pay", text: "Say what you want to settle and how much to keep in the bank." },
  { icon: Check, who: "You", title: "Allow the contact", text: "SplitFlow asks before its agent talks to Tessel Bank's. Only the question is sent." },
  { icon: Landmark, who: "Tessel Bank agent", title: "Keeps the balance private", text: "It answers only how much can be paid, never how much there is." },
  { icon: Equal, who: "SplitFlow code, not AI", title: "Works out the amount", text: "The smaller of what you owe and what the bank says can be paid." },
  { icon: Landmark, who: "You, in Tessel Bank's window", title: "Confirm the payment", text: "Nothing is paid until you confirm there. Then SplitFlow checks with the bank and updates the debt." },
];

/** The demo's payment as the logo's coin: €50 of a €120 debt now, the rest later. */
function HeroCoin() {
  return (
    <svg role="img" aria-label="A €120 debt cut in two: €50 paid now and €70 later" viewBox="0 0 640 780" className="mx-auto w-full max-w-sm lg:max-w-md">
      <path d="M310 0a310 310 0 0 0 0 620z" className="fill-night" />
      <path d="M330 140a310 310 0 0 1 0 620z" className="fill-gold" />
      <g className="fill-white font-bold">
        <text x="88" y="335" fontSize="104" letterSpacing="-4">€70</text>
        <text x="92" y="380" fontSize="26" className="fill-night-muted font-medium">later, on the tab</text>
      </g>
      <g className="fill-ink font-bold">
        <text x="366" y="475" fontSize="104" letterSpacing="-4">€50</text>
        <text x="370" y="520" fontSize="26" className="font-semibold">paid now</text>
      </g>
    </svg>
  );
}

export default function LandingPage() {
  return (
    <>
      <section data-landing className="grid items-center gap-10 py-8 lg:col-span-full lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:py-10">
        <div className="flex flex-col items-start gap-7">
          <h1 className="text-5xl leading-none font-bold tracking-[-0.045em] text-balance sm:text-7xl">
            Shared expenses, settled with your bank&rsquo;s agent.
          </h1>
          <p className="max-w-xl text-lg text-muted sm:text-xl">
            SplitFlow checks what you can afford, keeps the balance you choose, and pays only after you confirm in Tessel Bank.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={TOUR_HREF} className={`${primaryButton} min-h-14 px-7 text-lg`}>
              Take the guided tour
            </Link>
            <Link href="/groups/rome" className={`${secondaryButton} min-h-14 px-7 text-lg`}>
              Open the demo
            </Link>
            <p className="text-[15px] text-muted">Synthetic people and money</p>
          </div>
        </div>
        <HeroCoin />
      </section>

      <section aria-labelledby="how-it-works" className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <h2 id="how-it-works" className="text-3xl font-bold tracking-[-0.03em]">
          How a payment works
        </h2>
        <ol className="mt-4 divide-y divide-line">
          {STEPS.map(({ icon: Icon, who, title, text }) => (
            <li key={title} className="flex gap-4 py-5">
              <span aria-hidden="true" className={`flex size-11 shrink-0 items-center justify-center rounded-full border ${who.startsWith("You") ? "border-brand bg-brand text-white" : "border-line"}`}>
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-muted">{who}</p>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="max-w-prose text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
