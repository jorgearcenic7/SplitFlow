import type { ReactNode } from "react";
import { card } from "./styles";

/** Full-page message for a page that failed or does not exist, with the way out as children. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={`${card} flex flex-col items-start gap-3`}>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-slate-600">{text}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
