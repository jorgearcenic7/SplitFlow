import type { Metadata } from "next";
import type { ReactNode } from "react";
import { preload, preloadModule } from "react-dom";
import { RUNTIME_MODULES } from "../../../../tools/runtime-modules";
import "./globals.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: "Tessel Bank",
  description: "A simulated bank with fictitious money for the SplitFlow demo.",
  icons: "/mark.svg",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  preload("/fonts/archivo.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  // The assistant starts after React does (Assistant.tsx), so fetch it while the page loads.
  ["/site.js", "/confirm-dialog.js", "/site-actions.js", ...RUNTIME_MODULES.map((file) => `/runtime/${file}`)].forEach((href) => preloadModule(href, { as: "script" }));

  return (
    <html lang="en">
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
