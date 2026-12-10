"use client"

// The interactive part of /dashboard. It runs in the browser because it
// remembers which city is selected and changes when the visitor picks
// another one. Holding changing state is something only client components
// can do; server components render once and are done.
//
// The auth check is NOT here. It stays in the server component
// (app/dashboard/page.tsx), which only renders this after getUser() has
// confirmed who the visitor is.
//
// Division of work: this component owns the selected city and fetches the
// data for it. The section components only draw what they are given.

import { useState } from "react"
import type { CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import type { SavedFavorite } from "@/types/database"
import { useApi } from "@/lib/use-api"
import { skyFor } from "@/lib/sky"
import { CitySearch } from "@/components/city-search"
import { FavoritesList } from "@/components/favorites-list"
import { SaveFavoriteButton } from "@/components/save-favorite-button"
import { WeatherMap } from "@/components/weather-map"
import { SkyBackground } from "@/components/dashboard/sky-background"
import { DashboardHero } from "@/components/dashboard/dashboard-hero"
import { DailySection, HourlySection } from "@/components/dashboard/forecast-sections"
import { DetailTilesGrid } from "@/components/dashboard/detail-tiles-grid"

// Shown on first load so the dashboard is never empty.
const DEFAULT_CITY: CitySearchResult = {
  name: "София",
  country: "BG",
  state: "Област София град",
  lat: 42.6977,
  lon: 23.3219,
}

type Props = {
  // Read on the server by app/dashboard/page.tsx. null = could not load.
  favorites: SavedFavorite[] | null
}

export function WeatherDashboard({ favorites }: Props) {
  // The one piece of shared state. The search box and the favourites
  // change it; everything below is derived from it.
  const [city, setCity] = useState<CitySearchResult>(DEFAULT_CITY)

  // A new city means new URLs, and new URLs mean new requests. Both start
  // at once. Two requests, not one: if one fails, only its own sections
  // show an error.
  const coords = new URLSearchParams({ lat: String(city.lat), lon: String(city.lon) })
  const current = useApi<CurrentWeather>(`/api/weather?${coords}`)
  // One forecast request feeds two sections: the hourly strip and the
  // 5-day list are both derived from the same 40 readings.
  const forecast = useApi<ForecastResponse>(`/api/forecast?${coords}`)

  // The last reading that arrived, for any city. It is NOT shown as data
  // while a new city loads (useApi says "loading" at once); it only keeps
  // two things steady during the switch: the sky stays the old one until
  // the new one can fade in, and the big number can roll from the old
  // value to the new one. (Remembering a value from an earlier render by
  // updating state during render is React's documented pattern for this.)
  const [lastReading, setLastReading] = useState<CurrentWeather | null>(null)
  if (current.state.status === "loaded" && current.state.data !== lastReading) {
    setLastReading(current.state.data)
  }

  // A failed reading gets the neutral sky, never the previous city's.
  const sky = current.state.status !== "error" && lastReading ? skyFor(lastReading.icon) : null
  const heldTempC = current.state.status === "error" ? null : (lastReading?.tempC ?? null)

  // Today's high and low: the forecast for today, widened to include the
  // current reading (the forecast for "today" only covers hours still to
  // come, so it can miss this morning's low or this afternoon's high).
  const today = forecast.state.status === "loaded" ? forecast.state.data.daily[0] : undefined
  const range =
    current.state.status === "loaded" && today
      ? {
          highC: Math.max(current.state.data.tempC, today.maxC),
          lowC: Math.min(current.state.data.tempC, today.minC),
        }
      : null

  // Is the displayed city saved? Same rule as the database's unique
  // constraint: name + country. The id is what the button needs to remove it.
  const savedFavorite = favorites?.find(
    (f) => f.city_name === city.name && (f.country ?? "") === city.country,
  )

  return (
    // .dash: the dashboard's own glass and text strengths (globals.css 16).
    //
    // Layout. Phones: one column, in iOS order (search, hero, 24 hours,
    // 5 days, details, favourites, map). From 1024px: two columns, the
    // city on the left and a 380px side column with search, favourites
    // and the 5 days (like the side bar of the Mac weather app).
    // The trick that lets one set of components do both: the two column
    // boxes are `contents` on phones (as if they were not there, so their
    // children line up in one list and `order-*` sorts them), and real
    // columns from 1024px (lg:flex), where `lg:order-none` cancels the
    // sorting again.
    //
    // dash-reveal: each card fades up on first load, 80ms apart.
    <div className="dash flex flex-col gap-4 sm:gap-5">
      <SkyBackground sky={sky} />

      <div className="flex flex-col gap-4 sm:gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
        <div className="contents lg:flex lg:flex-col lg:gap-5">
          <DashboardHero
            city={city}
            state={current.state}
            heldTempC={heldTempC}
            range={range}
            onRetry={current.retry}
            className="dash-reveal order-1 [--reveal-delay:80ms] lg:order-none"
            action={
              // key: a new city gets a fresh button, so an old message
              // ("Този град вече е запазен") never sticks to the next city.
              <SaveFavoriteButton key={`${city.lat},${city.lon}`} city={city} savedId={savedFavorite?.id ?? null} />
            }
          />
          <HourlySection
            forecast={forecast.state}
            current={current.state}
            onRetry={forecast.retry}
            className="dash-reveal order-2 [--reveal-delay:240ms] lg:order-none"
          />
          <DetailTilesGrid
            state={current.state}
            onRetry={current.retry}
            className="order-4 lg:order-none"
            revealFromMs={400}
          />
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-5">
          {/* z-10: its dropdown opens over the cards below it. */}
          <div className="dash-reveal relative z-10 order-0 lg:order-none">
            <CitySearch onSelect={setCity} />
          </div>
          <FavoritesList
            favorites={favorites}
            selected={city}
            onSelect={setCity}
            className="dash-reveal order-5 [--reveal-delay:160ms] lg:order-none"
          />
          <DailySection
            forecast={forecast.state}
            current={current.state}
            onRetry={forecast.retry}
            className="dash-reveal order-3 [--reveal-delay:320ms] lg:order-none"
          />
        </div>
      </div>

      <WeatherMap lat={city.lat} lon={city.lon} className="dash-reveal [--reveal-delay:400ms]" />
    </div>
  )
}
