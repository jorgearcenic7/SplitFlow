import type { ReactNode } from "react";

/** The dark summary at the top of a page: a headline and, past the perforation, the figures behind it. */
export function Statement({ figures, children }: { figures: { label: string; value: string }[]; children: ReactNode }) {
  return (
    <section className="relative flex flex-col rounded-2xl bg-night text-white @3xl:flex-row">
      <div className="flex min-w-0 grow flex-col justify-between gap-6 p-5 sm:p-7">{children}</div>
      <dl className="relative flex justify-between gap-4 border-t-2 border-dashed border-night-line p-5 sm:px-7 @3xl:w-60 @3xl:flex-col @3xl:border-t-0 @3xl:border-l-2 @3xl:py-7">
        <span aria-hidden="true" className="absolute -top-2.75 -left-2.5 size-5 rounded-full bg-canvas @3xl:-left-2.75" />
        <span aria-hidden="true" className="absolute -top-2.75 -right-2.5 size-5 rounded-full bg-canvas @3xl:top-auto @3xl:right-auto @3xl:-bottom-2.5 @3xl:-left-2.75" />
        {figures.map(({ label, value }) => (
          <div key={label} className="flex flex-col justify-between gap-x-3 @3xl:flex-row @3xl:items-baseline">
            <dt className="text-sm text-night-muted">{label}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
