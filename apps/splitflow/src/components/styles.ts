/** Class names shared by several components. Buttons are at least 40px tall, so they are easy to tap. */
export const card = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

const button = "inline-flex min-h-10 items-center justify-center rounded-md border px-3 text-sm font-medium disabled:opacity-60";
export const primaryButton = `${button} border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800`;
export const secondaryButton = `${button} border-emerald-700 text-emerald-800 hover:bg-emerald-100`;
export const quietButton = `${button} border-slate-300 text-slate-700 hover:bg-slate-100`;

/** 16px text on phones: iOS zooms the page when a smaller field gets the focus. */
export const field = "min-h-10 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 sm:text-sm";
