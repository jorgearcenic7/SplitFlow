import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { StoreProvider } from "@/lib/store";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "SplitFlow",
  description: "Shared expenses that settle through your bank's agent.",
};

/** OpenBank's origin, for the "Reset demo" button. Same variable the build uses (tools/set-origins.mjs). */
const OPENBANK_ORIGIN = process.env.OPENBANK_ORIGIN ?? "http://127.0.0.1:3001";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <StoreProvider>
          <Header openbankOrigin={OPENBANK_ORIGIN} />
          <main className="mx-auto max-w-4xl px-4 py-8">
            {children}
            <Assistant />
          </main>
        </StoreProvider>
      </body>
    </html>
  );
}
