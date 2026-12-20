import { formatCents } from "@splitflow/domain";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold">SplitFlow</h1>
      <p className="text-lg text-slate-600">
        Shared expenses that settle through your bank&apos;s agent, with your permission.
      </p>
      <p className="text-sm text-slate-500">Demo trip to Rome: {formatCents(72000)} in shared expenses.</p>
    </main>
  );
}
