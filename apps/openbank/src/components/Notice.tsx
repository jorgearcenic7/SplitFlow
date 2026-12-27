import type { ReactNode } from "react";
import { Header } from "./Header";

export const primaryButton = "inline-flex min-h-12 items-center bg-glaze px-5 font-semibold text-white hover:bg-glaze-dark";

/** Full-page message for a page that failed or does not exist, with the way out as children. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="flex flex-col items-start gap-4 bg-surface p-5 sm:p-7">
          <h1 className="display text-3xl">{title}</h1>
          <p className="text-muted">{text}</p>
          {children}
        </section>
      </main>
    </>
  );
}
