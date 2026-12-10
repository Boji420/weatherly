// The frame every dashboard v2 card shares (spec J1): 16px corners, 1px
// border at ~7% of the text colour, a soft shadow in light mode, 20-24px
// padding, and its place in the grid (`area`, see .dash-grid in
// globals.css). The title is a real heading, so screen-reader users can
// jump card to card.

import type { ReactNode } from "react"

type Props = {
  area: "current" | "map" | "hourly" | "daily" | "air" | "wind" | "sun" | "details"
  title?: string
  // Something on the right of the title row (e.g. the map's tabs).
  aside?: ReactNode
  className?: string
  children: ReactNode
}

export function DashCard({ area, title, aside, className = "", children }: Props) {
  const headingId = `card-${area}`
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      style={{ gridArea: area }}
      className={`flex min-w-0 flex-col rounded-lg border border-dash-line bg-dash-card p-5 shadow-dash sm:p-6 ${className}`}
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
