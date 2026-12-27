/** Class names shared by several components. Buttons are at least 44px tall, so they are easy to tap. */
export const card = "rounded-3xl bg-surface p-5 sm:p-6";
export const darkCard = "rounded-3xl bg-ink p-5 text-white sm:p-6";

const button =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60";
export const primaryButton = `${button} bg-ink text-white hover:bg-ink/85`;
export const secondaryButton = `${button} bg-sunken hover:bg-line`;
export const mintButton = `${button} bg-mint text-mint-ink hover:bg-mint/85`;
export const darkOutlineButton = `${button} border border-night-line text-white hover:bg-night-line`;
export const iconButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface hover:bg-line";

/** 16px text: iOS zooms the page when a smaller field gets the focus. */
export const field = "min-h-12 w-full rounded-2xl bg-surface px-4 text-base font-medium placeholder:font-normal placeholder:text-muted";

export const demoLabel = "rounded-full bg-notice px-2.5 py-1 text-xs font-medium text-notice-ink";
