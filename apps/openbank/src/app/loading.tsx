import { Header } from "@/components/Header";

/** Shown while the bank opens or reads the visitor's accounts. */
export default function Loading() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="display text-3xl">Demo accounts</h1>
        <p role="status" className="mt-1 mb-5 text-muted">
          Loading your demo accounts…
        </p>
        <div aria-hidden="true" className="grid gap-1 motion-safe:animate-pulse md:grid-cols-2">
          <div className="h-56 bg-pine" />
          <div className="h-56 bg-mint" />
          <div className="h-44 bg-surface" />
          <div className="h-44 bg-surface" />
        </div>
      </main>
    </>
  );
}
