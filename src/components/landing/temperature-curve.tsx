// The live 24-hour temperature curve for Sofia (build spec B4).
//
// Real data: "now" (the current reading) plus the next eight 3-hour
// forecast readings = the next 24 hours. Drawn on the server as plain
// SVG; no chart library.
//
// How it is built:
// - The curve and the soft fill under it are one SVG, stretched to the
//   width of the page (preserveAspectRatio="none"). The line keeps its
//   2px thickness however it is stretched (vector-effect).
// - The dot, the "Сега" pill and the labels are normal HTML placed on top
//   at the same percentages, so text is never stretched.
// - Points are evenly spaced, one column per reading, so the labels line
//   up in a neat row even on a phone. (The current reading can be less
//   than 3 hours before the first forecast; at true time spacing those two
//   labels would collide.)
//
// Entrance, when it scrolls into view (CSS in globals.css section 12):
// the line draws itself left to right (draw-chart token, 1200ms), the
// fill fades in under it, and the "Сега" pill pops in last.
//
// Accessibility: the drawing is hidden from screen readers; the row of
// labels underneath is a real list ("Сега −2°, 05 −3°...").

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { cityHour, degrees } from "@/lib/format"
import { monotonePath } from "@/lib/chart"
import { Reveal } from "@/components/reveal"
import { ClockIcon } from "@/components/weather-ios/glass-card"

type TemperatureCurveProps = {
  current: CurrentWeather
  forecast: ForecastResponse
}

// The drawing's own coordinate space. It is stretched to the real size.
const WIDTH = 1152
const HEIGHT = 340
// The curve stays between these heights, leaving room above for the pill.
const TOP = HEIGHT * 0.17
const BOTTOM = HEIGHT * 0.9

export function TemperatureCurve({ current, forecast }: TemperatureCurveProps) {
  const readings = [
    { key: "now", label: "Сега", tempC: current.tempC },
    ...forecast.hourly.slice(0, 8).map((hour) => ({
      key: String(hour.time),
      label: cityHour(hour.time, forecast.timezoneOffset),
      tempC: hour.tempC,
    })),
  ]
  const count = readings.length
  if (count < 2) return null

  // Leave a little room above the warmest and below the coldest reading.
  const temps = readings.map((reading) => reading.tempC)
  const min = Math.min(...temps)
  const max = Math.max(...temps)
  const padding = Math.max(1.5, (max - min) * 0.15)
  const low = min - padding
  const high = max + padding

  // Column centres, as a fraction of the width: 0.5/9, 1.5/9 ... 8.5/9.
  const xFraction = (index: number) => (index + 0.5) / count
  const yFraction = (tempC: number) =>
    (TOP + (1 - (tempC - low) / (high - low)) * (BOTTOM - TOP)) / HEIGHT

  const points = readings.map((reading, index) => ({
    x: xFraction(index) * WIDTH,
    y: yFraction(reading.tempC) * HEIGHT,
  }))
  const line = monotonePath(points)
  const firstX = points[0]!.x
  const lastX = points[count - 1]!.x
  // The fill: the same curve, closed down to the bottom edge.
  const area = `${line} L${lastX},${HEIGHT} L${firstX},${HEIGHT} Z`

  const now = { left: xFraction(0) * 100, top: yFraction(current.tempC) * 100 }

  return (
    <Reveal y="0px" className="curve">
      <p className="flex items-center gap-1.5 type-eyebrow text-muted">
        <ClockIcon />
        Следващите 24 часа · София
      </p>

      <div className="relative mt-4 h-[200px] sm:h-[340px]" aria-hidden="true">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="curve-draw absolute inset-0 size-full overflow-visible"
        >
          <defs>
            {/* Sky colours left to right, very light. */}
            <linearGradient id="curve-fill-colour" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" style={{ stopColor: "var(--sky-peach)" }} />
              <stop offset="35%" style={{ stopColor: "var(--sky-pink)" }} />
              <stop offset="70%" style={{ stopColor: "var(--sky-violet)" }} />
              <stop offset="100%" style={{ stopColor: "var(--sky-blue)" }} />
            </linearGradient>
            {/* Fades the fill out towards the bottom. */}
            <linearGradient id="curve-fill-fade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.32" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id="curve-fill-mask" maskContentUnits="objectBoundingBox">
              <rect width="1" height="1" fill="url(#curve-fill-fade)" />
            </mask>
          </defs>

          <path d={area} fill="url(#curve-fill-colour)" mask="url(#curve-fill-mask)" className="curve-area" />
          <path
            d={line}
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* "Now": a dot on the curve and the pill above it. */}
        <span
          className="curve-pop absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-foreground bg-background"
          style={{ left: `${now.left}%`, top: `${now.top}%` }}
        />
        <span
          className="curve-pop absolute -translate-x-[18%] -translate-y-[calc(100%+14px)] rounded-pill bg-foreground px-3 py-1 font-mono text-[13px] whitespace-nowrap text-background shadow-chip"
          style={{ left: `${now.left}%`, top: `${now.top}%` }}
        >
          Сега {degrees(current.tempC)}
        </span>
      </div>

      {/* The readings as text: temperature over the hour, one column each,
          under its point on the curve. */}
      <ol className="mt-3 grid border-t border-border pt-3" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {readings.map((reading) => (
          <li key={reading.key} className="flex flex-col items-center gap-0.5">
            <span className="text-[13px] font-medium text-foreground tabular-nums sm:text-[15px]">
              {degrees(reading.tempC)}
            </span>
            <span className="font-mono text-[12px] text-muted sm:text-[13px]">{reading.label}</span>
          </li>
        ))}
      </ol>
    </Reveal>
  )
}
