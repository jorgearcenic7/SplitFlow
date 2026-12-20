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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <StoreProvider>
          <Header />
          <main className="mx-auto max-w-4xl px-4 py-8">
            {children}
            <Assistant />
          </main>
        </StoreProvider>
      </body>
    </html>
  );
}
