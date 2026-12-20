import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Assistant } from "@/components/Assistant";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "OpenReceipts",
  description: "Synthetic itemized receipts for the SplitFlow demo.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-slate-900 antialiased">
        <header className="border-b border-stone-200 bg-white">
          <nav className="mx-auto flex max-w-3xl items-center gap-6 px-6 py-3">
            <Link href="/" className="text-lg font-bold text-amber-800">
              OpenReceipts
            </Link>
            <Link href="/matches" className="text-sm text-slate-700 hover:underline">
              Suggested matches
            </Link>
          </nav>
        </header>
        {children}
        {/* In the layout, so the runtime keeps its chat when the visitor moves between pages. */}
        <div className="mx-auto max-w-3xl px-6 pb-12">
          <Assistant />
        </div>
      </body>
    </html>
  );
}
