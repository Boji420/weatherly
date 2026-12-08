"use client"

// Three-way theme switch in the header: light, dark, or follow the system.
//
// The three requirements, and where each one is met:
// - No flash on load: next-themes' script sets class="dark" on <html>
//   before the first paint (see theme-provider.tsx). This component is
//   not involved in that at all.
// - Remembered across a refresh: setTheme() saves the choice in
//   localStorage under "theme"; the script reads it on the next load.
// - OS preference as the default: with nothing saved, the theme is
//   "system" and follows the operating system, live.

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"

const OPTIONS = [
  { value: "light", label: "Светла тема", Icon: SunIcon },
  { value: "dark", label: "Тъмна тема", Icon: MoonIcon },
  { value: "system", label: "Като системата", Icon: MonitorIcon },
] as const

// true in the browser, false while rendering on the server. The server
// cannot know which theme was chosen (it lives in the visitor's
// localStorage), so until we are in the browser no button is shown as
// active. Otherwise the server's guess and the browser's truth would
// disagree, which React reports as a hydration error.
const noop = () => () => {}
function useIsBrowser() {
  return useSyncExternalStore(noop, () => true, () => false)
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isBrowser = useIsBrowser()

  return (
    <div
      role="group"
      aria-label="Смяна на темата"
      className="flex items-center rounded-full border border-border p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = isBrowser && theme === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-label={label}
            aria-pressed={active}
            title={label}
            className={`flex size-8 items-center justify-center rounded-full ${
              active
                ? "bg-surface-strong text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            <Icon />
          </button>
        )
      })}
    </div>
  )
}

// Inline icons in the text colour (project rule: no icon package).

function SunIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 1.75v2M10 16.25v2M1.75 10h2M16.25 10h2M4.17 4.17l1.41 1.41M14.42 14.42l1.41 1.41M4.17 15.83l1.41-1.41M14.42 5.58l1.41-1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />
    </svg>
  )
}

function MonitorIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="3.5" width="15" height="10" rx="1.5" />
      <path d="M7 17h6M10 13.5V17" />
    </svg>
  )
}
