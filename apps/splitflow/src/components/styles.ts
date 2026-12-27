/** Class names shared by several components. Buttons are at least 44px tall, so they are easy to tap. */
export const card = "rounded-2xl border border-line bg-surface p-5 sm:p-6";

const button =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold whitespace-nowrap transition-colors disabled:opacity-60";
export const primaryButton = `${button} bg-brand text-white hover:bg-brand/85`;
export const secondaryButton = `${button} border border-line bg-surface hover:bg-sunken`;
export const goldButton = `${button} bg-gold text-ink hover:bg-gold/85`;
export const nightButton = `${button} border border-night-muted text-white hover:bg-white/10`;
export const iconButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface hover:bg-line";

/** 16px text: iOS zooms the page when a smaller field gets the focus. */
export const field = "min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-base font-medium placeholder:font-normal placeholder:text-muted";
