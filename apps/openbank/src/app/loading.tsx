/** Shown while the bank opens or reads the visitor's accounts. */
export default function Loading() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-4xl font-bold">Tessel Bank</h1>
      <p role="status" className="text-slate-600">
        Loading your demo accounts…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-8 motion-safe:animate-pulse">
        {[0, 1].map((key) => (
          <div key={key} className="flex flex-col gap-3 rounded-xl bg-white p-5 shadow-sm sm:p-6">
            <div className="flex justify-between gap-4">
              <div className="h-6 w-32 rounded bg-slate-200" />
              <div className="h-6 w-24 rounded bg-slate-200" />
            </div>
            <div className="h-4 w-2/3 rounded bg-slate-100" />
            <div className="h-4 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </main>
  );
}
