"use client"

// "Качество на въздуха" (spec J7), from OpenWeatherMap's free air
// pollution API through our /api/air route (spec J0).
// - The level in words (Добро ... Много лошо), OpenWeatherMap's index
//   (1 to 5) in a badge coloured green -> red, and a dot of that colour.
// - A sparkline of the index for the next ~4 days (the API's hourly
//   forecast): higher line = worse air.
// - PM2.5 and PM10, the two kinds of fine dust, in µg/m³.
// It has its own request, so if air quality fails only this card shows
// an error; the rest of the dashboard is unaffected.

import type { AirQuality, AqiLevel } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { SectionError } from "@/components/section-error"
import { DashCard } from "./dash-card"

// BULGARIAN-COPY.md, "Въздух — нива 1–5".
const LEVELS: Record<AqiLevel, string> = {
  1: "Добро",
  2: "Задоволително",
  3: "Умерено",
  4: "Лошо",
  5: "Много лошо",
}

const SPARK_W = 200
const SPARK_H = 44
const micrograms = new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 0 })
const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"

export function AirCard({ air, onRetry }: { air: ApiState<AirQuality>; onRetry: () => void }) {
  return (
    <DashCard area="air" title="Качество на въздуха">
      {air.status === "error" && <SectionError message={air.message} onRetry={onRetry} />}
      {air.status === "loading" && (
        <>
          <span className="sr-only">Зареждане…</span>
          <div aria-hidden="true" className="flex h-[144px] flex-col gap-3">
            <span className={`h-7 w-32 ${skeleton}`} />
            <span className={`h-11 w-full ${skeleton}`} />
            <span className={`h-4 w-40 ${skeleton}`} />
          </div>
        </>
      )}
      {air.status === "loaded" && <AirBody air={air.data} />}
    </DashCard>
  )
}

function AirBody({ air }: { air: AirQuality }) {
  const colour = `var(--aqi-${air.aqi})`
  // Step line: each hour's index held until the next hour.
  const hours = air.forecast
  const x = (index: number) => (index / Math.max(hours.length - 1, 1)) * SPARK_W
  const y = (level: number) => 4 + (1 - (level - 1) / 4) * (SPARK_H - 8)
  const path = hours
    .map((hour, index) => `${index === 0 ? "M" : `H${x(index).toFixed(1)} V`}${index === 0 ? `${x(0)},${y(hour.aqi)}` : y(hour.aqi)}`)
    .join(" ")

  return (
    <div className="flex flex-1 flex-col">
      <p className="text-[22px] leading-7 font-semibold xl:text-[20px] min-[1440px]:text-[22px]">{LEVELS[air.aqi]}</p>
      <p className="mt-1.5 flex items-center gap-2">
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />
        <span
          className="rounded-pill px-2 py-0.5 font-mono text-[13px] tabular-nums"
          style={{ background: `color-mix(in srgb, ${colour} 22%, transparent)` }}
        >
          {air.aqi}/5
        </span>
      </p>

      <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" aria-hidden="true" className="mt-3 h-11 w-full overflow-visible">
        <path d={path} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>

      <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-[12px] text-muted">
        <div className="flex gap-1 whitespace-nowrap">
          <dt>PM2.5</dt>
          <dd className="text-foreground tabular-nums">{micrograms.format(air.pm2_5)} µg/m³</dd>
        </div>
        <div className="flex gap-1 whitespace-nowrap">
          <dt>PM10</dt>
          <dd className="text-foreground tabular-nums">{micrograms.format(air.pm10)} µg/m³</dd>
        </div>
      </dl>
    </div>
  )
}
