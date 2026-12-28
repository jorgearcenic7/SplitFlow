import type { ReactNode } from "react";

/** The bank's name on top of its pages. `children` are the page's own controls, on the right. */
export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="flex min-h-16 items-center gap-6 border-b border-line px-4 py-2 sm:px-10 lg:border-0 lg:px-16 lg:pt-6">
      <p className="display mr-auto flex shrink-0 items-center gap-2.5 text-xl whitespace-nowrap">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG that needs no optimizing */}
        <img src="/mark.svg" alt="" width={34} height={34} />
        Tessel Bank
      </p>
      <p className="text-sm text-muted max-md:hidden">Simulated bank, synthetic people and money</p>
      {children}
    </header>
  );
}
