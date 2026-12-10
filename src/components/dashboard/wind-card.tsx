"use client"

// "Вятър" (spec J8): a compass dial with an arrow at the real wind
// direction, the speed in m/s and km/h, and gusts when OpenWeatherMap
// sends them (the line is left out when it does not).
//
// Direction: OpenWeatherMap gives where the wind comes FROM (0° = from
// the north). The text says it that way, like a forecast ("С" = northerly
// wind); the arrow shows where the air is GOING, so it points the
// opposite way (+180°).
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

const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"
// The four letters sit centred on a circle of radius 35, inside the ticks
// and outside the needle, so nothing is drawn over them (J12 contrast).
const POINTS = [
  { label: "С", x: 50, y: 15 },
  { label: "И", x: 85, y: 50 },
  { label: "Ю", x: 50, y: 85 },
  { label: "З", x: 15, y: 50 },
]

export function WindCard({ state, cityKey, onRetry }: { state: ApiState<CurrentWeather>; cityKey: string; onRetry: () => void }) {
  return (
    <DashCard area="wind" title="Вятър">
      {state.status === "error" && <SectionError message={state.message} onRetry={onRetry} />}
      {state.status === "loading" && (
        <div className="flex h-[102px] items-center gap-4">
          <span className="sr-only">Зареждане…</span>
          <span aria-hidden="true" className={`size-24 shrink-0 rounded-full ${skeleton}`} />
          <span aria-hidden="true" className="flex flex-col gap-2">
            <span className={`h-6 w-20 ${skeleton}`} />
            <span className={`h-4 w-16 ${skeleton}`} />
          </span>
        </div>
      )}
      {state.status === "loaded" && <WindBody key={cityKey} data={state.data} />}
    </DashCard>
  )
}

function WindBody({ data }: { data: CurrentWeather }) {
  const direction = data.windDeg === null ? null : windDirection(data.windDeg)
  // At 1280 the card is at its narrowest (a quarter row), so the compass
  // shrinks a little there to leave the speed room on one line.
  return (
    <div className="flex items-center gap-4 xl:gap-3 min-[1440px]:gap-4">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-24 shrink-0 xl:size-20 min-[1440px]:size-24">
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
          <text key={point.label} x={point.x} y={point.y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[11px] font-semibold">
            {point.label}
          </text>
        ))}
        {data.windDeg !== null && (
          <g className="wind-needle" style={{ "--wind-to": `${data.windDeg + 180}deg` } as CSSProperties}>
            {/* Drawn pointing up (north); rotated to where the wind goes. */}
            <line x1="50" y1="70" x2="50" y2="30" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M50 22 L56 34 L44 34 Z" fill="var(--accent)" />
            <circle cx="50" cy="50" r="3.5" fill="var(--foreground)" />
          </g>
        )}
      </svg>

      <div className="min-w-0">
        {/* The number large, the unit small: "12,4 м/с" still fits on one
            line in the narrowest card (1280px). */}
        <p className="text-[26px] leading-8 font-semibold whitespace-nowrap tabular-nums xl:text-[24px] min-[1440px]:text-[26px]">
          {windSpeedNumber(data.windMs)}
          <span className="ml-1 text-[15px] font-medium text-muted">м/с</span>
        </p>
        <p className="text-[14px] text-muted tabular-nums">{windKmh(data.windMs)}</p>
        {direction && (
          <p className="mt-1 text-[14px]">
            <abbr title={`${direction.long} вятър`} className="no-underline">
              {direction.short}
            </abbr>
          </p>
        )}
        {data.windGustMs !== null && (
          <p className="mt-1 text-[13px] text-muted">Пориви до {windSpeed(data.windGustMs)}</p>
        )}
      </div>
    </div>
  )
}
