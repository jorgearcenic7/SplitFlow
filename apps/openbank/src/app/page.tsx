import { formatCents } from "@splitflow/domain";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold">OpenBank</h1>
      <p className="text-lg text-slate-600">A simulated bank. All accounts and money are fictitious.</p>
      <p className="text-sm text-slate-500">Synthetic demo balance: {formatCents(8000)}</p>
    </main>
  );
}
