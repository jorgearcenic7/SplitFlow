import { Header } from "@/components/Header";

/** Shown while the bank opens or reads the visitor's accounts. */
export default function Loading() {
  return (
    <>
      <Header />
      <main className="px-4 pt-5 sm:px-10 lg:px-16 lg:pt-10">
        <h1 className="display mb-3 text-2xl sm:text-3xl">Accounts</h1>
        <p role="status" className="text-muted">
          Loading your demo accounts…
        </p>
        <div aria-hidden="true" className="mt-8 grid max-w-3xl gap-6 motion-safe:animate-pulse">
          <div className="h-24 w-72 max-w-full bg-line" />
          <div className="h-44 bg-line" />
        </div>
      </main>
    </>
  );
}
