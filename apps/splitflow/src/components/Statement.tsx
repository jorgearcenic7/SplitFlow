import type { ReactNode } from "react";

/** The top of a page: a headline and, between two rules, the figures behind it. */
export function Statement({ figures, children }: { figures: { label: string; value: string }[]; children: ReactNode }) {
  return (
    <section className="col-span-full flex flex-col gap-6">
      {children}
      <dl className="grid auto-cols-fr grid-flow-col gap-4 border-y border-line py-3.5">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
