/** Class names shared by several components. Buttons are at least 44px tall, so they are easy to tap. */
export const card = "rounded-2xl bg-sunken p-5 sm:p-6";
export const sectionTitle = "text-lg font-semibold";

const button =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4.5 text-[15px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60";
export const primaryButton = `${button} bg-brand text-white hover:bg-brand/85`;
export const secondaryButton = `${button} border border-control bg-surface hover:bg-sunken`;
export const nightButton = `${button} border border-night-muted text-white hover:bg-white/10`;
export const iconButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface hover:bg-line";

/** 16px text: iOS zooms the page when a smaller field gets the focus. */
export const field = "min-h-12 w-full rounded-xl border border-control bg-surface px-4 text-base font-medium placeholder:font-normal placeholder:text-muted";
