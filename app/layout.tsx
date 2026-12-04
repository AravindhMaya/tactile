import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import SiteHeader, { HeaderShell } from "@/components/SiteHeader";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tactile — Interactive components for AI products", template: "%s · Tactile" },
  description: "Interactive components for AI products. Discover them on the wall, tune them live, copy them into your app.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f1011",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Suspense fallback={<HeaderShell />}>
          <SiteHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-tactile-line">
          <div data-frame className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-tactile-muted sm:px-6">
            <span>Tactile — Interactive components for AI products.</span>
            <span>Free under MIT.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
