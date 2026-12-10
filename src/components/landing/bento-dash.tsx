"use client"

// The REAL dashboard v2 cards (Part J), shown on the landing page with
// the landing's live data: in the bento previews and, larger, in the
// detail panels (spec K). Nothing here is a copy or a mock-up of a card;
// it is the same component the dashboard renders, handed "loaded" data.
//
// Everything on this file's output is decoration: the bento card and the
// panel tiles mark it aria-hidden and inert, so the cards' own buttons
// (retry, save) can never be reached. The retry callbacks therefore do
// nothing.
//
// .dash-v2 gives them the dashboard's colours (navy in dark mode).

import type { ReactNode } from "react"
import type { AirQuality, CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import type { SavedFavorite } from "@/types/database"
import type { FavoriteWeather } from "@/lib/use-favorite-weather"
import { FitScale } from "@/components/fit-scale"
import { CurrentCard } from "@/components/dashboard/current-card"
import { HourlyCard } from "@/components/dashboard/hourly-card"
import { DailyCard } from "@/components/dashboard/daily-card"
import { AirCard } from "@/components/dashboard/air-card"
import { WindCard } from "@/components/dashboard/wind-card"
import { SunMoonCard } from "@/components/dashboard/sun-moon-card"
import { DetailsCard } from "@/components/dashboard/details-card"
import { MyCities } from "@/components/dashboard/sidebar"
import { SidebarGlobe } from "@/components/dashboard/sidebar-globe"
import { formatCity } from "@/components/city-search"

const noop = () => {}
const loaded = <T,>(data: T) => ({ status: "loaded" as const, data })

// A city as the dashboard knows it.
export type LandingCity = CitySearchResult & { weather: CurrentWeather; forecast: ForecastResponse | null }

// `fill`: scale up or down to fill the whole box, width and height (the
// panels' tiles, review fix 15). `fitHeight`: shrink to fit the height
// too (the bento previews).
type Fit = { width?: number; fitHeight?: boolean; fill?: boolean }

function Dash({ width, fitHeight, fill, children }: { width: number; fitHeight?: boolean; fill?: boolean; children: ReactNode }) {
  return (
    <FitScale width={width} fitHeight={fitHeight || fill} grow={fill}>
      <div className="dash-v2 dash-static text-foreground">{children}</div>
    </FitScale>
  )
}

export function NowDash({ city, width = 400, fitHeight, fill }: { city: LandingCity } & Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <CurrentCard
        city={city}
        state={loaded(city.weather)}
        forecast={city.forecast ? loaded(city.forecast) : { status: "loading" }}
        heldTempC={city.weather.tempC}
        onRetry={noop}
        saveButton={null}
        headingLevel="h3"
      />
    </Dash>
  )
}

export function HourlyDash({ city, width = 460, fitHeight, fill }: { city: LandingCity } & Fit) {
  if (!city.forecast) return null
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <HourlyCard forecast={loaded(city.forecast)} cityKey={`${city.lat},${city.lon}`} onRetry={noop} />
    </Dash>
  )
}

export function DailyDash({ city, width = 380, fitHeight, fill }: { city: LandingCity } & Fit) {
  if (!city.forecast) return null
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <DailyCard forecast={loaded(city.forecast)} current={loaded(city.weather)} onRetry={noop} />
    </Dash>
  )
}

export function DetailsDash({ city, width = 340, fitHeight, fill }: { city: LandingCity } & Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <DetailsCard state={loaded(city.weather)} onRetry={noop} />
    </Dash>
  )
}

export function WindDash({ city, width = 340, fitHeight, fill, stacked = false }: { city: LandingCity; stacked?: boolean } & Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <WindCard state={loaded(city.weather)} cityKey={`${city.lat},${city.lon}`} onRetry={noop} layout={stacked ? "stacked" : "side"} />
    </Dash>
  )
}

export function SunMoonDash({ city, width = 340, fitHeight, fill }: { city: LandingCity } & Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <SunMoonCard state={loaded(city.weather)} onRetry={noop} />
    </Dash>
  )
}

export function AirDash({ air, width = 340, fitHeight, fill }: { air: AirQuality } & Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <AirCard air={loaded(air)} onRetry={noop} />
    </Dash>
  )
}

// The sidebar's "Моите градове" list with the example cities (never a
// real user's list), and optionally the sidebar's globe under it.
export function CitiesDash({ cities, globe = false, width = 280, fitHeight, fill }: { cities: LandingCity[]; globe?: boolean } & Fit) {
  const favorites: SavedFavorite[] = cities.map((city) => ({ id: city.name, city_name: city.name, country: city.country, lat: city.lat, lon: city.lon }))
  const weather: Record<string, FavoriteWeather> = Object.fromEntries(cities.map((city) => [city.name, loaded(city.weather)]))
  const first = cities[0]
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <div className="rounded-lg border border-dash-line bg-dash-panel py-4 shadow-dash">
        <MyCities
          favorites={favorites}
          weather={weather}
          selected={first}
          onSelect={noop}
          onRemove={noop}
          message={null}
          onRetryList={noop}
          onClose={noop}
        />
        {globe && first && (
          <div className="mt-4">
            <SidebarGlobe
              markers={cities.map((city) => ({ key: city.name, lat: city.lat, lon: city.lon, tempC: city.weather.tempC }))}
              active={{ lat: first.lat, lon: first.lon, tempC: first.weather.tempC }}
            />
          </div>
        )}
      </div>
    </Dash>
  )
}

// The dashboard's search pill with its suggestion list, as it looks after
// typing "Пло" (rows written by the dashboard's own formatCity). These three are the REAL first answers our /api/geocode
// gives for "Пло" (checked 10 Dec 2026). Two letters ("Пл") return
// nothing from Open-Meteo, so the preview starts at three.
const TYPED = "Пло"
const RESULTS = [
  { name: "Пловдив", state: "Пловдив", country: "BG" },
  { name: "Плоещ", state: "Прахова", country: "RO" },
  { name: "Плоцк", state: "Masovian Voivodeship", country: "PL" },
]

export function SearchDash({ width = 360, fitHeight, fill }: Fit) {
  return (
    <Dash width={width} fitHeight={fitHeight} fill={fill}>
      <div className="relative flex h-11 items-center rounded-pill border border-accent bg-dash-card pl-11 text-base shadow-dash">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="7" cy="7" r="4.75" />
          <path d="m10.5 10.5 3.25 3.25" />
        </svg>
        {TYPED}
        <span className="ml-px inline-block h-5 w-px bg-foreground" />
      </div>
      <ul className="mt-2 overflow-hidden rounded-xl border border-dash-line bg-dash-card shadow-dash">
        {RESULTS.map((city, index) => (
          <li key={city.name} className={`px-4 py-3 text-sm ${index === 0 ? "bg-dash-raised" : ""}`}>
            {formatCity({ ...city, lat: 0, lon: 0 })}
          </li>
        ))}
      </ul>
    </Dash>
  )
}
