"use client"

// "Вятър" (spec J8): a compass dial with an arrow at the real wind
// direction, the speed in m/s and km/h, and gusts when OpenWeatherMap
// sends them (the line is left out when it does not).
//
// Direction: OpenWeatherMap gives where the wind comes FROM (0° = from
// the north). The text says it that way, in words ("от запад"); the
// arrows show where the air is GOING, so they point the opposite way
// (+180°).
//
// Motion: the arrow springs into place from north on first load and
// again on every city switch (the dial is keyed by city; `spring` motion
// token, which overshoots a little and settles). Reduced motion: it
// simply points the right way.

import type { CSSProperties } from "react"
import type { CurrentWeather } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { windDirection, windKmh, windSpeed, windSpeedNumber } from "@/lib/format"
import { SectionError } from "@/components/section-error"
import { DashCard } from "./dash-card"
import { WindArrow } from "./dash-icons"

const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"
// The four letters sit centred on a circle of radius 35, inside the ticks
// and outside the needle, so nothing is drawn over them (J12 contrast).
const POINTS = [
  { label: "С", x: 50, y: 15 },
  { label: "И", x: 85, y: 50 },
  { label: "Ю", x: 50, y: 85 },
  { label: "З", x: 15, y: 50 },
]

type Props = {
  state: ApiState<CurrentWeather>
  cityKey: string
  onRetry: () => void
  // "stacked": the compass under the readings, larger, for a tall box
  // (the landing's bento panel tile). The dashboard uses "side".
  layout?: "side" | "stacked"
}

export function WindCard({ state, cityKey, onRetry, layout = "side" }: Props) {
  const loaded = state.status === "loaded" ? state.data : null
  if (layout === "stacked" && loaded) {
    return (
      <DashCard area="wind" title="Вятър">
        <WindReadings data={loaded} />
        <div className="mt-4 flex justify-center">
          <Compass key={cityKey} windDeg={loaded.windDeg} />
        </div>
      </DashCard>
    )
  }
  // The compass sits in the card's side column (beside the title), so the
  // card is only as tall as the compass (review fix 6).
  const side =
    state.status === "error" ? undefined : loaded ? (
      <Compass key={cityKey} windDeg={loaded.windDeg} />
    ) : (
      <span aria-hidden="true" className={`size-30 shrink-0 rounded-full ${skeleton}`} />
    )
  return (
    <DashCard area="wind" title="Вятър" side={side}>
      {state.status === "error" && <SectionError message={state.message} onRetry={onRetry} />}
      {state.status === "loading" && (
        <div className="flex flex-col gap-2">
          <span className="sr-only">Зареждане…</span>
          <span aria-hidden="true" className={`h-7 w-20 ${skeleton}`} />
          <span aria-hidden="true" className={`h-4 w-14 ${skeleton}`} />
          <span aria-hidden="true" className={`h-4 w-24 ${skeleton}`} />
        </div>
      )}
      {loaded && <WindReadings data={loaded} />}
    </DashCard>
  )
}

function WindReadings({ data }: { data: CurrentWeather }) {
  const direction = data.windDeg === null ? null : windDirection(data.windDeg)
  return (
    <div className="min-w-0">
      {/* The number large, the unit small. */}
      <p className="text-[26px] leading-7 font-semibold whitespace-nowrap tabular-nums">
        {windSpeedNumber(data.windMs)}
        <span className="ml-1 text-[15px] font-medium text-muted">м/с</span>
      </p>
      <p className="text-[14px] leading-[18px] text-muted tabular-nums">{windKmh(data.windMs)}</p>
      {/* Words and an arrow, never a lone letter (review fix 1). */}
      {direction && data.windDeg !== null && (
        <p className="mt-0.5 flex items-center gap-1 text-[13px] leading-5 whitespace-nowrap">
          <WindArrow fromDegrees={data.windDeg} />
          {direction.from}
        </p>
      )}
      {data.windGustMs !== null && (
        <p className="text-[12px] leading-[18px] whitespace-nowrap text-muted tabular-nums">Пориви до {windSpeed(data.windGustMs)}</p>
      )}
    </div>
  )
}

// 120px dial (review fix 6). The letters stay: on the dial they are
// clearly compass points, not numbers.
function Compass({ windDeg }: { windDeg: number | null }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-30 shrink-0">
      <circle cx="50" cy="50" r="46" fill="none" stroke="var(--dash-line)" strokeWidth="1.5" />
      {/* A tick every 10°; none at the four letters. */}
      {Array.from({ length: 36 }, (_, i) => i % 9 === 0 ? null : (
        <line
          key={i}
          x1="50"
          y1="4"
          x2="50"
          y2="8"
          stroke="var(--muted)"
          strokeWidth="0.75"
          transform={`rotate(${i * 10} 50 50)`}
        />
      ))}
      {POINTS.map((point) => (
        <text key={point.label} x={point.x} y={point.y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[10px] font-semibold">
          {point.label}
        </text>
      ))}
      {windDeg !== null && (
        <g className="wind-needle" style={{ "--wind-to": `${windDeg + 180}deg` } as CSSProperties}>
          {/* Drawn pointing up (north); rotated to where the wind goes. */}
          <line x1="50" y1="70" x2="50" y2="30" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M50 22 L56 34 L44 34 Z" fill="var(--accent)" />
          <circle cx="50" cy="50" r="3.5" fill="var(--foreground)" />
        </g>
      )}
    </svg>
  )
}
