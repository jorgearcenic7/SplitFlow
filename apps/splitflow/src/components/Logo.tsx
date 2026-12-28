/** The mark: a coin cut in two, with one half slid down. The left half takes the text color given in className. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <path d="M23 2a18 18 0 0 0 0 36z" fill="currentColor" />
      <path d="M25 10a18 18 0 0 1 0 36z" className="fill-gold" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[21px] leading-none font-bold tracking-[-0.02em] max-[24rem]:gap-1.5 max-[24rem]:text-[17px]">
      <Mark className="size-7.5 text-brand max-[24rem]:size-6.5" />
      SplitFlow
    </span>
  );
}
