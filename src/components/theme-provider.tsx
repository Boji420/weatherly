"use client"

// Light/dark theme for the whole app, via next-themes.
//
// What it does:
// - Puts class="dark" (or nothing) on <html>. Tailwind's dark: variant and
//   our colour tokens in globals.css switch on that class.
// - Remembers the visitor's choice in localStorage ("theme"), so it
//   survives a refresh.
// - With no saved choice, follows the operating system (enableSystem).
// - Injects a tiny script that runs BEFORE the page is painted and sets the
//   class straight away, so there is no flash of the wrong theme.
//
// It is a client component because it reads localStorage and listens to
// the system setting, which only exist in the browser.

import { ThemeProvider as NextThemesProvider } from "next-themes"
import type { ReactNode } from "react"

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      // Stops every colour transition from animating at the moment of
      // switching, so the whole page changes in one clean step.
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  )
}
