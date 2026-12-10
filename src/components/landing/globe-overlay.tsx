// The two callouts beside the globe (spec H1), in Cloudflare's
// "engineering" frame: a thin dashed outline (SVG, so the dashes stay
// crisp at any size) with solid corner brackets. Desktop only: on smaller
// screens the globe needs all the room.
//
// They arrive 150ms after the city labels, once the globe has loaded
// (globals.css, .globe-overlay: opacity + 12px, 900ms).

import type { CSSProperties } from "react"

const CALLOUTS = [
  {
    text: "Всеки град и село — търсенето намира и най-малките места.",
    className: "left-0 top-[120px]",
  },
  {
    text: "Живо време. Ако едно измерване е по-старо от час, взимаме ново.",
    className: "right-0 top-[300px]",
  },
]

export function GlobeOverlay() {
  return (
    <>
      {CALLOUTS.map((callout) => (
        <p
          key={callout.text}
          className={`globe-overlay absolute z-10 w-[232px] bg-night/80 p-4 text-[16px] leading-[1.4] text-on-sky max-lg:hidden dark:bg-surface/80 ${callout.className}`}
          style={{ "--overlay-delay": "150ms" } as CSSProperties}
        >
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <rect
              width="100%"
              height="100%"
              fill="none"
              stroke="var(--globe-line)"
              strokeOpacity="0.7"
              strokeDasharray="4 4"
            />
          </svg>
          {/* Corner brackets, solid. */}
          <span aria-hidden="true" className="absolute -top-px -left-px size-2.5 border-t-2 border-l-2 border-(--globe-line)" />
          <span aria-hidden="true" className="absolute -top-px -right-px size-2.5 border-t-2 border-r-2 border-(--globe-line)" />
          <span aria-hidden="true" className="absolute -bottom-px -left-px size-2.5 border-b-2 border-l-2 border-(--globe-line)" />
          <span aria-hidden="true" className="absolute -right-px -bottom-px size-2.5 border-r-2 border-b-2 border-(--globe-line)" />
          {callout.text}
        </p>
      ))}
    </>
  )
}
