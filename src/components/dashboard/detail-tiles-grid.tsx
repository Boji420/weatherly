// Six small glass tiles under the forecast, as in iOS Weather (spec DESIGN
// DIRECTION, dashboard item 6): Усеща се като, Влажност, Вятър, Налягане,
// Видимост, Изгрев/Залез. All six come from the ONE current-weather
// reading the dashboard already has: no extra request.
//
// Three states: loading (labels shown, pale blocks for the values), error
// (one message + retry instead of six empty tiles), loaded. A value that
// OpenWeatherMap left out shows "—".
//
// (The landing page preview has its own three-tile version,
// weather-ios/detail-tiles.tsx, sized to shrink inside the hero window.)

import type { CSSProperties, ReactNode } from "react"
import type { CurrentWeather } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { cityTime, degrees, pressure, visibility, windSpeed } from "@/lib/format"
import { revealStaggerMs } from "@/lib/motion"
import { SectionError } from "@/components/section-error"

type DetailTilesGridProps = {
  state: ApiState<CurrentWeather>
  onRetry: () => void
  className?: string
  // First-load entrance: the first tile starts after this many ms, each
  // next one 80ms later. Set on each glass tile itself (see globals.css 16).
  revealFromMs: number
}

type Tile = { label: string; icon: ReactNode; value: (w: CurrentWeather) => string; note?: (w: CurrentWeather) => string | null }

const DASH = "—"

const TILES: Tile[] = [
  { label: "Усеща се като", icon: <ThermometerIcon />, value: (w) => degrees(w.feelsLikeC) },
  { label: "Влажност", icon: <DropIcon />, value: (w) => `${w.humidity}%` },
  { label: "Вятър", icon: <WindIcon />, value: (w) => windSpeed(w.windMs) },
  { label: "Налягане", icon: <GaugeIcon />, value: (w) => (w.pressureHpa === null ? DASH : pressure(w.pressureHpa)) },
  { label: "Видимост", icon: <EyeIcon />, value: (w) => (w.visibilityM === null ? DASH : visibility(w.visibilityM)) },
  {
    // Sunrise big, sunset underneath, in the CITY's local time.
    label: "Изгрев",
    icon: <SunriseIcon />,
    value: (w) => (w.sunrise === null ? DASH : cityTime(w.sunrise, w.timezoneOffset)),
    note: (w) => (w.sunset === null ? null : `Залез ${cityTime(w.sunset, w.timezoneOffset)}`),
  },
]

export function DetailTilesGrid({ state, onRetry, className = "", revealFromMs }: DetailTilesGridProps) {
  const reveal = (index: number) => ({ "--reveal-delay": `${revealFromMs + index * revealStaggerMs}ms` }) as CSSProperties

  if (state.status === "error") {
    return (
      <div className={`dash-reveal glass rounded-xl p-4 text-foreground ${className}`} style={reveal(0)}>
        <SectionError message={state.message} onRetry={onRetry} />
      </div>
    )
  }

  return (
    <dl aria-busy={state.status === "loading"} className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${className}`}>
      {TILES.map((tile, index) => {
        const note = state.status === "loaded" ? tile.note?.(state.data) : null
        return (
          <div key={tile.label} className="dash-reveal glass flex min-h-30 flex-col rounded-xl p-4 text-foreground" style={reveal(index)}>
            {/* On phones a label can need two lines ("Усеща се като"), so
                every label gets room for two there: values stay level. */}
            <dt className="flex items-start gap-1.5 type-eyebrow leading-tight text-muted max-sm:min-h-[2lh]">
              {tile.icon}
              {tile.label}
            </dt>
            <dd className="pt-4">
              {state.status === "loaded" ? (
                <>
                  <span className="block text-[28px] leading-tight font-medium tracking-[-0.02em]">{tile.value(state.data)}</span>
                  {note && <span className="mt-0.5 block type-small text-muted">{note}</span>}
                </>
              ) : (
                <>
                  <span className="sr-only">Зареждане…</span>
                  <span aria-hidden="true" className="block h-8 w-20 rounded-md bg-foreground/10 motion-safe:animate-pulse" />
                </>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

// --- Label icons: inline SVG in the text colour, 14px (spec Part C). ---------

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-px size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

function ThermometerIcon() {
  return (
    <Icon>
      <path d="M6.5 9.3V3a1.5 1.5 0 0 1 3 0v6.3a3 3 0 1 1-3 0Z" />
      <path d="M8 6.5v4.5" />
    </Icon>
  )
}

function DropIcon() {
  return (
    <Icon>
      <path d="M8 1.75C6.3 4.2 4 6.9 4 9.6a4 4 0 0 0 8 0c0-2.7-2.3-5.4-4-7.85Z" />
    </Icon>
  )
}

function WindIcon() {
  return (
    <Icon>
      <path d="M1.75 6h8.5a2 2 0 1 0-2-2" />
      <path d="M1.75 10h10.5a2 2 0 1 1-2 2" />
    </Icon>
  )
}

function GaugeIcon() {
  return (
    <Icon>
      <path d="M2.4 12a6.25 6.25 0 1 1 11.2 0" />
      <path d="m8 9 2.5-3" />
    </Icon>
  )
}

function EyeIcon() {
  return (
    <Icon>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
    </Icon>
  )
}

function SunriseIcon() {
  return (
    <Icon>
      <path d="M4.5 11a3.5 3.5 0 0 1 7 0M1.5 13.5h13M8 2v3.5M6 4l2-2 2 2M2.8 7.8l1 1M13.2 7.8l-1 1" />
    </Icon>
  )
}
