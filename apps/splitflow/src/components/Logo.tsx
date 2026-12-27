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
    <span className="flex items-center gap-2 text-2xl leading-none font-bold tracking-[-0.035em] sm:text-[28px]">
      <Mark className="size-8 text-brand sm:size-10" />
      SplitFlow
    </span>
  );
}
