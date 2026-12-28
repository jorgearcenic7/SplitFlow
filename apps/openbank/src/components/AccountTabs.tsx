"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

export interface AccountTab {
  id: string;
  holder: string;
  balance: string;
  statement: ReactNode;
}

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/** One account at a time, with every balance in its tab. */
export function AccountTabs({ accounts }: { accounts: AccountTab[] }) {
  const [selected, setSelected] = useState(0);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEPS[event.key];
    if (!step) return;
    const next = (selected + step + accounts.length) % accounts.length;
    setSelected(next);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label="Accounts" onKeyDown={onKeyDown} className="flex gap-2.5 sm:gap-5">
        {accounts.map(({ id, holder, balance }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-controls={`panel-${id}`}
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
            className="min-w-0 flex-1 border-b-3 border-line pt-2 pb-3 text-left hover:border-control aria-selected:border-glaze aria-selected:font-semibold"
          >
            <span className="block text-sm sm:text-base">{holder}</span>
            <span className="block text-sm font-normal text-muted tabular-nums">{balance}</span>
          </button>
        ))}
      </div>
      {accounts.map(({ id, statement }, index) => (
        <section key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={index !== selected} className="mt-8">
          {statement}
        </section>
      ))}
    </>
  );
}
