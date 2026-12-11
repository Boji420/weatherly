import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { motionCssVariables } from "@/lib/motion";

// Fonts (build spec A1). next/font downloads them at build time and serves
// them from our own domain: no request to Google from the visitor.
//
// 'cyrillic' is required: the interface is in Bulgarian. Without it the
// browser would fall back to another font for every Cyrillic letter.
//
// Inter is a "variable" font: ONE file that contains every weight, so the
// thin 200 (big temperature) up to 700 cost a single download.
const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

// For live numbers: the clock, temperatures in the live line, counters.
// Monospaced, so digits don't shift sideways as they change.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Weatherly",
  // The search-result snippet (BULGARIAN-COPY.md, "Мета описание").
  description:
    "Weatherly — времето за всеки град: текущо време, прогноза за 24 часа и 5 дни, любими градове и карта. Безплатно и на български.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes' script adds class="dark" (and
    // style="color-scheme: dark") to <html> in the browser BEFORE React
    // starts. React then sees an <html> that differs from what the server
    // sent and would warn about it. The difference is intended, so we tell
    // React to accept it. It applies to this one element only, not to the
    // page inside it.
    //
    // style: the motion tokens from src/lib/motion.ts, written as CSS
    // variables, so CSS transitions use the same numbers as JS animations.
    <html
      lang="bg"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      style={motionCssVariables as CSSProperties}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col font-sans">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
