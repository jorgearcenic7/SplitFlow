import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { preload, preloadModule } from "react-dom";
import { RUNTIME_MODULES } from "../../../../tools/runtime-modules";
import { Assistant } from "@/components/Assistant";
import { Header } from "@/components/Header";
import { GuidedTour } from "@/components/GuidedTour";
import { BottomNav } from "@/components/Nav";
import { OPENBANK_ORIGIN } from "@/lib/openbank-origin";
import { StoreProvider } from "@/lib/store";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "SplitFlow",
  description: "Shared expenses that settle through your bank's agent.",
};

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export default function RootLayout({ children }: { children: ReactNode }) {
  // Both start after React does (store.tsx, Assistant.tsx), so fetch them while the page loads.
  preload("/api/v1/groups", { as: "fetch", crossOrigin: "anonymous" });
  ["/site.js", "/confirm-dialog.js", "/model-picker.js", "/model-catalog.js", "/site-actions.js", ...RUNTIME_MODULES.map((file) => `/runtime/${file}`)].forEach((href) => preloadModule(href, { as: "script" }));

  return (
    <html lang="en" className={schibsted.variable}>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <StoreProvider>
          {/* Three columns on desktop: the menu, the page and the agent. The landing page has no menu, so its header sits
              on top of it. The assistant must never move in the tree, because the runtime owns its DOM. */}
          <div className="lg:grid lg:min-h-dvh lg:grid-cols-[13.5rem_minmax(0,1fr)_clamp(24rem,33.4vw,30rem)] lg:has-data-landing:grid-cols-[minmax(0,1fr)_clamp(24rem,33.4vw,30rem)] lg:has-data-landing:grid-rows-[auto_1fr]">
            <Header openbankOrigin={OPENBANK_ORIGIN} />
            <main className="@container min-w-0 px-4 pt-6 pb-44 lg:mx-auto lg:w-full lg:max-w-5xl lg:px-10 lg:pt-9 lg:pb-12 lg:has-data-landing:px-14 lg:has-data-landing:pt-2">{children}</main>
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
