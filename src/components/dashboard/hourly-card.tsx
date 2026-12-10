"use client"

// "Прогноза на всеки 3 часа" (spec J7). The free forecast comes in 3-hour
// steps, so this card says so in its title instead of pretending to be
// hourly. 8 slots = the next 24 hours: time (the city's clock), Meteocon,
// temperature, chance of rain or snow.
//
// Above the values, the same kind of curve as the landing page's
// (lib/chart.ts makes the smooth line): one point per column, so each
// point sits right above its own temperature. It draws itself in from
// left to right when the card first shows and again on every city switch
// (the drawing is keyed by city, so it starts over). Reduced motion: it
// is simply there.
//
// Phones and narrow columns: the row keeps 52px per slot and scrolls
// sideways rather than squeezing.
//
// Height: the card is as tall as its row (the 5-day card sets it), and the
// curve takes whatever room is left, so there is no empty band at the
// bottom (review fix 6).

import type { ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { cityClock, degrees, percent } from "@/lib/format"
import { monotonePath } from "@/lib/chart"
import { SectionError } from "@/components/section-error"
import { DashCard } from "./dash-card"
import { DashWeatherIcon, DropIcon } from "./dash-icons"

const SLOTS = 8
const CURVE_W = 800 // the drawing's own units; stretched to the real width
const CURVE_H = 56

export function HourlyCard({ forecast, cityKey, onRetry }: { forecast: ApiState<ForecastResponse>; cityKey: string; onRetry: () => void }) {
  return (
    <DashCard area="hourly" title="Прогноза на всеки 3 часа">
      {forecast.status === "error" && <SectionError message={forecast.message} onRetry={onRetry} />}
      {forecast.status === "loading" && <HourlySkeleton />}
      {forecast.status === "loaded" && <HourlyStrip key={cityKey} forecast={forecast.data} />}
    </DashCard>
  )
}

function HourlyStrip({ forecast }: { forecast: ForecastResponse }) {
  const slots = forecast.hourly.slice(0, SLOTS)
  // A curve needs two points. OpenWeatherMap always sends 40 slots, so
  // this should never show, but if it does, say so instead of a blank card.
  if (slots.length < 2) return <p className="text-sm text-muted">Услугата за времето е недостъпна в момента</p>
  const temps = slots.map((slot) => slot.tempC)
  const min = Math.min(...temps)
  const max = Math.max(...temps)
  const span = Math.max(max - min, 1)
  // Column centres across the width; the warmest slot near the top, the
  // coldest near the bottom (8px of room at each edge).
  const points = slots.map((slot, index) => ({
    x: ((index + 0.5) / slots.length) * CURVE_W,
    y: 8 + (1 - (slot.tempC - min) / span) * (CURVE_H - 16),
  }))
  const line = monotonePath(points)
  const area = `${line} L${points.at(-1)!.x},${CURVE_H} L${points[0]!.x},${CURVE_H} Z`

  return (
    <div className="-mx-5 flex flex-1 flex-col overflow-x-auto px-5 [scrollbar-width:thin]">
      <div className="flex min-w-[416px] flex-1 flex-col">
        <svg
          viewBox={`0 0 ${CURVE_W} ${CURVE_H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="hourly-curve min-h-14 w-full flex-1 overflow-visible"
        >
          <defs>
            <linearGradient id="hourly-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--sky-violet)", stopOpacity: 0.28 }} />
              <stop offset="100%" style={{ stopColor: "var(--sky-violet)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#hourly-fill)" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>

        <ol className="mt-2 grid" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
          {slots.map((slot) => (
            <li key={slot.time} className="flex flex-col items-center gap-1.5">
              <span className="text-[12px] text-muted tabular-nums">{cityClock(slot.time, forecast.timezoneOffset)}</span>
              <DashWeatherIcon icon={slot.icon} label={slot.condition} size="md" />
              <span className="text-[15px] leading-5 font-semibold tabular-nums">{degrees(slot.tempC)}</span>
              <span className="flex items-center gap-0.5 text-[12px] text-muted tabular-nums">
                <DropIcon />
                {percent(slot.pop)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"

function HourlySkeleton() {
  return (
    <>
      <span className="sr-only">Зареждане…</span>
      <div aria-hidden="true" className="h-[178px]">
        <div className={`h-14 w-full ${skeleton}`} />
        <div className="mt-2 grid grid-cols-8 gap-2">
          {Array.from({ length: SLOTS }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className={`h-4 w-6 ${skeleton}`} />
              <span className={`size-10 rounded-pill ${skeleton}`} />
              <span className={`h-5 w-7 ${skeleton}`} />
              <span className={`h-4 w-8 ${skeleton}`} />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
