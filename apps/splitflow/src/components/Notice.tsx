import type { ReactNode } from "react";
import { card } from "./styles";

/** Full-page message for a page that failed or does not exist, with the way out as children. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={`${card} flex flex-col items-start gap-3`}>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted">{text}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
