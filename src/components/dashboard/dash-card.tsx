// The frame every dashboard v2 card shares (spec J1): 16px corners, 1px
// border at ~7% of the text colour, a soft shadow in light mode, 20-24px
// padding, and its place in the grid (`area`, see .dash-grid in
// globals.css). The title is a real heading, so screen-reader users can
// jump card to card.

import { useId, type CSSProperties, type ReactNode } from "react"

export type CardArea = "current" | "map" | "hourly" | "daily" | "air" | "wind" | "sun" | "details"

// J10: on first load the cards rise and fade in one after another, 40ms
// apart, in reading order. Each card gets its place in this list as
// --rise-i; the CSS (.dash-rise in globals.css) turns it into a delay.
// Only on first load: the cards stay mounted when the city changes, so
// the animation does not replay.
const RISE_ORDER: CardArea[] = ["current", "map", "hourly", "daily", "air", "wind", "sun", "details"]

export function cardPlacement(area: CardArea): CSSProperties {
  return { gridArea: area, "--rise-i": RISE_ORDER.indexOf(area) } as CSSProperties
}

type Props = {
  area: CardArea
  title?: string
  // Something on the right of the title row (e.g. the map's tabs).
  aside?: ReactNode
  className?: string
  children: ReactNode
}

export function DashCard({ area, title, aside, className = "", children }: Props) {
  // useId: unique even when the same card appears twice on one page
  // (the landing's bento previews and their panels, spec K).
  const headingId = `card-${area}-${useId()}`
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      style={cardPlacement(area)}
      className={`dash-rise flex min-w-0 flex-col rounded-lg border border-dash-line bg-dash-card p-5 shadow-dash sm:p-6 ${className}`}
    >
      {(title || aside) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <h2 id={headingId} className="text-[15px] leading-5 font-semibold">
              {title}
            </h2>
          )}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}
