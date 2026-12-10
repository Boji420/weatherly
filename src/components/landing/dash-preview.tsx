"use client"

// The real dashboard (Part J), as pictures for the hero's product panel
// (spec B2): the same cards, sidebar list, globe, chips and top bar the
// dashboard uses, with live data, laid out at a FIXED design size and
// scaled to fit their frame (FitScale).
//
// Why fixed layouts here instead of the dashboard's own page layout: the
// dashboard switches between its phone and desktop layouts by the width
// of the browser window. In the hero, the "desktop" and the "phone" are
// both small frames on the same wide screen, so the window width would
// pick the wrong layout for one of them. So each frame gets its own grid,
// written once below, and the cards inside are the real ones.
//
// Decoration only: the panel around them is aria-hidden and inert.
// .dash-v2 gives the dashboard's colours: white cards on pale grey in
// light mode, the navy family in dark mode (same as the dashboard).

import type { CSSProperties, ReactNode } from "react"
import type { AirQuality, ForecastResponse } from "@/types/weather"
import type { SavedFavorite } from "@/types/database"
import type { FavoriteWeather } from "@/lib/use-favorite-weather"
import { FitScale } from "@/components/fit-scale"
import { Wordmark } from "@/components/site-header"
import { CurrentCard } from "@/components/dashboard/current-card"
import { HourlyCard } from "@/components/dashboard/hourly-card"
import { DailyCard } from "@/components/dashboard/daily-card"
import { AirCard } from "@/components/dashboard/air-card"
import { DetailsCard } from "@/components/dashboard/details-card"
import { MyCities } from "@/components/dashboard/sidebar"
import { SidebarGlobe } from "@/components/dashboard/sidebar-globe"
import { CityChips } from "@/components/dashboard/city-chips"
import { CityNow } from "@/components/dashboard/city-now"
import type { LandingCity } from "./bento-dash"

const noop = () => {}
const loaded = <T,>(data: T) => ({ status: "loaded" as const, data })

// The desktop window's content is designed at 1200 x 720, the phone's
// screen at 375 x 780 (the phone frame's 260 x 540, at phone size).
export const DESKTOP_W = 1200
export const DESKTOP_H = 720
export const PHONE_W = 375

type Props = { active: LandingCity; cities: LandingCity[]; air: AirQuality | null }

function favouritesOf(cities: LandingCity[]) {
  const favorites: SavedFavorite[] = cities.map((city) => ({ id: city.name, city_name: city.name, country: city.country, lat: city.lat, lon: city.lon }))
  const weather: Record<string, FavoriteWeather> = Object.fromEntries(cities.map((city) => [city.name, loaded(city.weather)]))
  return { favorites, weather }
}

function Cards({ active, children }: { active: LandingCity; children?: ReactNode }) {
  const key = `${active.lat},${active.lon}`
  return (
    <>
      <CurrentCard city={active} state={loaded(active.weather)} forecast={active.forecast ? loaded(active.forecast) : { status: "loading" }} heldTempC={active.weather.tempC} onRetry={noop} saveButton={<SavedPill />} headingLevel="h3" />
      {active.forecast && <HourlyCard forecast={loaded(active.forecast)} cityKey={key} onRetry={noop} />}
      {active.forecast && <DailyCard forecast={loaded(active.forecast)} current={loaded(active.weather)} onRetry={noop} />}
      {children}
    </>
  )
}

// The desktop dashboard: sidebar (logo, "Моите градове", globe), the top
// bar (search pill, the city and its clock), then current | hourly over
// current | 5 days | air quality, with the details card under the current
// card. The details card takes the bottom-left corner so the current card
// is only as tall as its content (no empty band inside it; live review
// fix 8).
export function DesktopDash({ active, cities, air }: Props) {
  const { favorites, weather } = favouritesOf(cities)
  const grid: CSSProperties = {
    display: "grid",
    gap: 16,
    gridTemplateColumns: "34fr 40fr 26fr",
    gridTemplateRows: "auto 1fr auto",
    gridTemplateAreas: '"current hourly hourly" "current daily air" "details daily air"',
  }
  return (
    <FitScale width={DESKTOP_W} fitHeight grow>
      <div className="dash-v2 dash-static grid grid-cols-[220px_minmax(0,1fr)] bg-dash-page text-foreground" style={{ height: DESKTOP_H }}>
        <aside className="flex flex-col border-r border-dash-line bg-dash-panel pt-6">
          <div className="px-5 pb-5">
            <Wordmark href="/" />
          </div>
          <MyCities favorites={favorites} weather={weather} selected={active} onSelect={noop} onRemove={noop} message={null} onRetryList={noop} onClose={noop} />
          <div className="mt-4 px-5">
            <SidebarGlobe
              markers={cities.map((city) => ({ key: city.name, lat: city.lat, lon: city.lon, tempC: city.weather.tempC }))}
              active={{ lat: active.lat, lon: active.lon, tempC: active.weather.tempC }}
            />
          </div>
        </aside>
        <div className="flex min-w-0 flex-col px-5 pb-5">
          <header className="flex h-[72px] shrink-0 items-center gap-4">
            <SearchPill className="w-[400px]" />
            <div className="ml-auto">
              <CityNow name={active.name} country={active.country} timezoneOffset={active.weather.timezoneOffset} />
            </div>
          </header>
          <div className="min-h-0 flex-1" style={grid}>
            <Cards active={active}>
              {air && <AirCard air={loaded(air)} onRetry={noop} />}
              <DetailsCard state={loaded(active.weather)} onRetry={noop} />
            </Cards>
          </div>
        </div>
      </div>
    </FitScale>
  )
}

// The phone dashboard: logo and "Моите градове", the search, the city
// chips, then the cards in one column (the screen crops the bottom).
export function PhoneDash({ active, cities }: Omit<Props, "air">) {
  const { favorites, weather } = favouritesOf(cities)
  return (
    <FitScale width={PHONE_W} grow>
      <div className="dash-v2 dash-static flex flex-col gap-4 bg-dash-page px-4 pt-12 pb-6 text-foreground">
        <div className="flex items-center justify-between gap-3">
          <Wordmark href="/" />
          <span className="inline-flex h-9 items-center gap-2 rounded-pill border border-dash-line bg-dash-card px-3.5 text-[14px] font-medium">
            <StarIcon />
            Моите градове
          </span>
        </div>
        <SearchPill className="w-full" />
        <CityChips favorites={favorites} weather={weather} selected={active} onSelect={noop} phoneOnly={false} />
        <div className="flex flex-col gap-4">
          <Cards active={active} />
        </div>
      </div>
    </FitScale>
  )
}

// The dashboard's search pill, empty, with its placeholder (the real one
// is an interactive form; this is a picture of it).
function SearchPill({ className }: { className: string }) {
  return (
    <div className={`relative flex h-11 items-center rounded-pill border border-dash-line bg-dash-card pl-11 text-base text-muted shadow-dash ${className}`}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="absolute top-1/2 left-4 size-4 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3.25 3.25" />
      </svg>
      Търсете град…
    </div>
  )
}

// The save button as it looks for a saved city („Запазен").
function SavedPill() {
  return (
    <span className="glass flex h-9 items-center gap-1.5 rounded-pill px-4 text-sm font-medium text-foreground">
      <StarIcon filled />
      Запазен
    </span>
  )
}

function StarIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8L10 2.5z" />
    </svg>
  )
}

// The statement section's card (spec B4): the dashboard's real
// "Прогноза на всеки 3 часа" card for Sofia, at the page's own width. It
// is a real card with real text (a screen reader reads it), not a
// picture, so it is not inert. .dash-static: the curve is drawn at once,
// because the card mounts before it scrolls into view.
export function HourlyPreview({ forecast, cityKey }: { forecast: ForecastResponse; cityKey: string }) {
  return (
    <div className="dash-v2 dash-static flex text-foreground [&>section]:flex-1">
      <HourlyCard forecast={loaded(forecast)} cityKey={cityKey} onRetry={noop} />
    </div>
  )
}
