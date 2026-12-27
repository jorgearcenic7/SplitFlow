import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { preload, preloadModule } from "react-dom";
import { RUNTIME_MODULES } from "../../../../tools/runtime-modules";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { GuidedTour } from "@/components/GuidedTour";
import { BottomNav } from "@/components/Nav";
import { StoreProvider } from "@/lib/store";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "SplitFlow",
  description: "Shared expenses that settle through your bank's agent.",
};

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

/** Tessel Bank's origin, for the "Reset demo" button. Same variable the build uses (tools/set-origins.mjs). */
const OPENBANK_ORIGIN = process.env.OPENBANK_ORIGIN ?? "http://127.0.0.1:3001";

export default function RootLayout({ children }: { children: ReactNode }) {
  // Both start after React does (store.tsx, Assistant.tsx), so fetch them while the page loads.
  preload("/api/v1/groups", { as: "fetch", crossOrigin: "anonymous" });
  ["/site.js", "/confirm-dialog.js", "/model-picker.js", "/model-catalog.js", "/site-actions.js", ...RUNTIME_MODULES.map((file) => `/runtime/${file}`)].forEach((href) => preloadModule(href, { as: "script" }));

  return (
    <html lang="en" className={schibsted.variable}>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <StoreProvider>
          <Header openbankOrigin={OPENBANK_ORIGIN} />
          <div className="mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] items-start gap-5 px-4 pt-4 pb-24 lg:grid-cols-[minmax(0,1fr)_26rem] lg:px-8 lg:pt-6 lg:pb-8">
            {/* The landing page lays its sections straight on this grid: a full-width hero, then the steps next to
                the assistant. The assistant itself must never move in the tree, because the runtime owns its DOM. */}
            <main className="@container min-w-0 has-data-landing:contents">{children}</main>
            <Assistant />
          </div>
          <BottomNav />
          {/* It reads the address, which the pages built ahead of time do not know. */}
          <Suspense>
            <GuidedTour />
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
