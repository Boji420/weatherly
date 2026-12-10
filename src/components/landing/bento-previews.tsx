// What sits on each bento card's sky (build spec B5): the REAL weather
// components with live data, shrunk to fit, plus a drawn map.
//
// Scaling works exactly like the hero window (globals.css section 8):
// each preview is designed at a fixed width, and <Scaled> redefines the
// spacing step as a slice of the card's actual width, so the whole
// preview shrinks like a picture on a phone.
//
// All of it is decoration (the card's title says what it is): the card
// marks it aria-hidden and inert. The favourite cities are fixed examples
// (София, Пловдив, Варна) with live temperatures, never a real user's
// list (Part F, item 9). The search shows what typing "Пл" looks like.

import type { CSSProperties, ReactNode } from "react"
import type { CityWeather } from "@/lib/landing-data"
import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import { degrees } from "@/lib/format"
import { CurrentSummary } from "@/components/weather-ios/current-summary"
import { DetailTiles } from "@/components/weather-ios/detail-tiles"
import { HourlyGlass } from "@/components/weather-ios/hourly-glass"
import { DailyGlass } from "@/components/weather-ios/daily-glass"
import { GlassCard } from "@/components/weather-ios/glass-card"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"

// A box designed at `width` px that shrinks with its container.
function Scaled({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div className="@container w-full" style={{ maxWidth: width }}>
      <div style={{ "--spacing": `calc(100cqw / ${width / 4})` } as CSSProperties}>{children}</div>
    </div>
  )
}

export function NowPreview({ current, highC, lowC }: { current: CurrentWeather; highC: number; lowC: number }) {
  return (
    <Scaled width={480}>
      <CurrentSummary
        city="София"
        tempC={current.tempC}
        description={current.description}
        highC={highC}
        lowC={lowC}
        size="lg"
        countUpOnView
      />
      <DetailTiles className="mt-6" feelsLikeC={current.feelsLikeC} humidity={current.humidity} windMs={current.windMs} />
    </Scaled>
  )
}

const SEARCH_RESULTS = [
  { name: "Пловдив", country: "BG" },
  { name: "Плевен", country: "BG" },
  { name: "Плоцк", country: "PL" },
]

export function SearchPreview() {
  return (
    <Scaled width={320}>
      <div className="glass flex h-12 items-center gap-2.5 radius-14 px-4 fs-16 text-foreground">
        <SearchIcon />
        <span>
          Пл
          {/* The text cursor after the typed letters. */}
          <span className="ml-px inline-block h-[1.1em] w-px translate-y-[0.15em] bg-foreground" />
        </span>
      </div>
      <ul className="glass mt-2 radius-16 p-1.5 text-foreground">
        {SEARCH_RESULTS.map((city, index) => (
          <li
            key={city.name}
            className={`flex items-center justify-between radius-10 px-3 py-2.5 fs-16 ${index === 0 ? "bg-foreground/8" : ""}`}
          >
            <span className="font-medium">{city.name}</span>
            <span className="fs-13 font-medium text-muted">{city.country}</span>
          </li>
        ))}
      </ul>
    </Scaled>
  )
}

export function HourlyPreview({ current, forecast }: { current: CurrentWeather; forecast: ForecastResponse }) {
  return (
    <Scaled width={340}>
      <HourlyGlass now={current} hours={forecast.hourly} timezoneOffset={forecast.timezoneOffset} count={5} size="lg" />
    </Scaled>
  )
}

export function DailyPreview({ current, forecast }: { current: CurrentWeather; forecast: ForecastResponse }) {
  return (
    <Scaled width={340}>
      <DailyGlass days={forecast.daily} nowTempC={current.tempC} timezoneOffset={forecast.timezoneOffset} count={5} size="lg" />
    </Scaled>
  )
}

export function FavouritesPreview({ cities }: { cities: CityWeather[] }) {
  return (
    <Scaled width={320}>
      <GlassCard label="Любими градове" icon={<StarIcon />}>
        <ul className="flex flex-col">
          {cities.map(({ name, weather }, index) => (
            <li key={name} className={`flex items-center gap-3 py-2.5 ${index > 0 ? "border-t border-foreground/10" : ""}`}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="fs-17 font-semibold">{name}</span>
                <span className="truncate fs-13 font-medium text-muted first-letter:uppercase">{weather.description}</span>
              </span>
              <WeatherIcon icon={weather.icon} label="" className="size-9" />
              <span className="w-12 text-right fs-28 font-light tracking-[-0.03em]">{degrees(weather.tempC)}</span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </Scaled>
  )
}

// The map card: a drawn, static picture of a weather map (Part F, item 9:
// NOT the Ventusky map, which is far too heavy for the landing page).
// Isobar-like lines, soft rain areas and the three example cities with
// their live temperatures, placed roughly where they are on a real map.
// "slice" crops it like a photo on narrow screens instead of squashing it.
// The cluster stays inside the middle ~420 units, the part still visible
// on a phone after the crop.
const MAP_CITIES = [
  { name: "София", x: 440, y: 250 },
  { name: "Пловдив", x: 515, y: 302 },
  { name: "Варна", x: 680, y: 214 },
]

export function MapPreview({ cities }: { cities: CityWeather[] }) {
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="size-full">
        <defs>
          <pattern id="map-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="11" cy="11" r="1.2" style={{ fill: "var(--on-sky)" }} opacity="0.12" />
          </pattern>
          <radialGradient id="map-rain">
            <stop offset="0%" style={{ stopColor: "var(--sky-blue)" }} stopOpacity="0.55" />
            <stop offset="60%" style={{ stopColor: "var(--sky-violet)" }} stopOpacity="0.28" />
            <stop offset="100%" style={{ stopColor: "var(--sky-violet)" }} stopOpacity="0" />
          </radialGradient>
          {/* Ragged edges for the rain areas, like a radar picture. */}
          <filter id="map-ragged" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="40" />
          </filter>
        </defs>

        <rect width="1200" height="440" fill="url(#map-dots)" />

        <g fill="none" style={{ stroke: "var(--on-sky)" }} strokeOpacity="0.14" strokeWidth="1.5">
          <path d="M-20 120 C 200 60, 380 160, 600 110 S 980 40, 1220 100" />
          <path d="M-20 200 C 180 150, 420 250, 640 190 S 1000 130, 1220 180" />
          <path d="M-20 300 C 240 250, 440 360, 700 300 S 1020 240, 1220 290" />
          <path d="M-20 390 C 260 350, 520 430, 760 380 S 1060 340, 1220 370" />
        </g>

        <g filter="url(#map-ragged)">
          <ellipse cx="330" cy="170" rx="170" ry="95" fill="url(#map-rain)" />
          <ellipse cx="640" cy="120" rx="130" ry="70" fill="url(#map-rain)" />
          <ellipse cx="930" cy="330" rx="190" ry="90" fill="url(#map-rain)" />
        </g>

        {MAP_CITIES.map((spot) => {
          const city = cities.find((entry) => entry.name === spot.name)
          if (!city) return null
          const label = `${spot.name} ${degrees(city.weather.tempC)}`
          const width = label.length * 8.6 + 24
          return (
            <g key={spot.name}>
              <circle cx={spot.x} cy={spot.y} r="5" style={{ fill: "var(--on-sky)" }} />
              <circle cx={spot.x} cy={spot.y} r="11" fill="none" style={{ stroke: "var(--on-sky)" }} strokeOpacity="0.4" />
              <rect x={spot.x + 16} y={spot.y - 15} width={width} height="30" rx="15" style={{ fill: "var(--on-sky)" }} fillOpacity="0.16" />
              <text x={spot.x + 28} y={spot.y + 5} fontSize="15" fontWeight="600" style={{ fill: "var(--on-sky)" }}>
                {label}
              </text>
            </g>
          )
        })}
      </svg>

      {/* The map's layer switch, as in the dashboard; "Валежи" selected. */}
      <div className="absolute bottom-6 left-6 flex gap-2 sm:bottom-7 sm:left-7">
        {["Температура", "Валежи", "Вятър"].map((layer) => (
          <span
            key={layer}
            className={`rounded-pill px-3.5 py-1.5 text-[13px] font-semibold ${
              layer === "Валежи" ? "bg-on-sky text-night" : "bg-on-sky/15 text-on-sky"
            }`}
          >
            {layer}
          </span>
        ))}
      </div>
    </div>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.75" />
      <path d="m10.5 10.5 3.25 3.25" />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="m8 2 1.7 3.6 3.9.5-2.9 2.7.8 3.9L8 10.8l-3.5 1.9.8-3.9-2.9-2.7 3.9-.5Z" />
    </svg>
  )
}
