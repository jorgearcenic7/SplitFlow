import type { ReactNode } from "react";

/** The bank's bar. `children` are the page's own controls, on the right. */
export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="bg-pine text-white">
      <div className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <p className="display flex items-center gap-3 text-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG that needs no optimizing */}
          <img src="/mark.svg" alt="" width={40} height={40} />
          Tessel Bank
        </p>
        <p className="order-last w-full text-sm text-pine-muted sm:order-none sm:ml-auto sm:w-auto">Simulated bank, synthetic people and money</p>
        {children}
      </div>
    </header>
  );
}
