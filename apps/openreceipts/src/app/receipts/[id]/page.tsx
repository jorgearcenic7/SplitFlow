import Link from "next/link";
import { notFound } from "next/navigation";
import { ReceiptCard } from "@/components/ReceiptCard";
import { findReceipt } from "@/lib/receipts";

export default async function ReceiptPage({ params }: PageProps<"/receipts/[id]">) {
  const { id } = await params;
  const receipt = findReceipt(id);
  if (!receipt) notFound();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <Link href="/" className="text-sm text-amber-800 hover:underline">
        ← All receipts
      </Link>
      <ReceiptCard receipt={receipt} />
      <p className="text-sm text-slate-500">Synthetic demo receipt. No real purchase or payment.</p>
    </main>
  );
}
