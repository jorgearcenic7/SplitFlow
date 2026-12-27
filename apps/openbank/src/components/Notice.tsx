import type { ReactNode } from "react";

export const primaryButton =
  "inline-flex min-h-10 items-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800";

/** Full-page message for a page that failed or does not exist, with the way out as children. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-4xl font-bold">Tessel Bank</p>
      <section className="flex flex-col items-start gap-3 rounded-xl bg-white p-5 shadow-sm sm:p-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-slate-600">{text}</p>
        {children}
      </section>
    </main>
  );
}
