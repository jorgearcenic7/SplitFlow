import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/Nav";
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
    <html lang="en" className={GeistSans.variable}>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <StoreProvider>
          <div className="mx-auto max-w-[90rem] px-4 pb-24 lg:px-8 lg:pb-8">
            <Header openbankOrigin={OPENBANK_ORIGIN} />
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
              <main className="@container min-w-0">{children}</main>
              <Assistant />
            </div>
          </div>
          <BottomNav />
        </StoreProvider>
      </body>
    </html>
  );
}
