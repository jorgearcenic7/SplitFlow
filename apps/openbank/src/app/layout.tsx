import type { Metadata } from "next";
import type { ReactNode } from "react";
import { preloadModule } from "react-dom";
import { RUNTIME_MODULES } from "../../../../tools/runtime-modules";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "Tessel Bank",
  description: "A simulated bank with fictitious money for the SplitFlow demo.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // The assistant starts after React does (Assistant.tsx), so fetch it while the page loads.
  ["/site.js", "/site-actions.js", ...RUNTIME_MODULES.map((file) => `/runtime/${file}`)].forEach((href) => preloadModule(href, { as: "script" }));

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
