// A frosted-glass card with a small uppercase label and icon on top: the
// iOS Weather card (spec Part C). The see-through fill, blur and edge come
// from the `glass` class in globals.css.
//
// Every size here is in Tailwind steps (p-4, gap-1.5) or fs-*/radius-*,
// so the card shrinks correctly inside the scaled hero preview.

import type { ReactNode } from "react"

type GlassCardProps = {
  label: string
  icon: ReactNode
  children: ReactNode
  size?: "lg" | "sm"
  className?: string
  // Dashboard extras (stage 12). The landing previews use none of them.
  headingId?: string // so other elements can point at the heading
  action?: ReactNode // e.g. the map's layer buttons, right of the label
  busy?: boolean // true while loading: aria-busy for screen readers
}

// "sm" is the phone preview: tighter padding and a smaller label, so the
// label stays on one line in a 260px-wide screen.
const CARD_SIZES = {
  lg: { card: "radius-20 p-4", label: "fs-13 tracking-[0.06em]" },
  sm: { card: "radius-16 p-3", label: "fs-11 tracking-[0.04em]" },
} as const

export function GlassCard({ label, icon, children, size = "lg", className = "", headingId, action, busy }: GlassCardProps) {
  const s = CARD_SIZES[size]
  const heading = (
    <h2 id={headingId} className={`flex items-center gap-1.5 whitespace-nowrap ${s.label} font-semibold text-muted uppercase`}>
      {icon}
      {label}
    </h2>
  )
  return (
    <section
      aria-labelledby={headingId}
      aria-busy={busy || undefined}
      className={`glass ${s.card} text-foreground ${className}`}
    >
      {action ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {heading}
          {action}
        </div>
      ) : (
        heading
      )}
      <div className="mt-3">{children}</div>
    </section>
  )
}

// Small label icons, drawn inline in the text colour (no icon package).

export function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75V8l2.25 1.5" />
    </svg>
  )
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 6.5h12M5.5 1.75v2.5M10.5 1.75v2.5" />
    </svg>
  )
}
