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
import { CitySearch } from "@/components/city-search"
import { CurrentWeatherCard } from "@/components/current-weather-card"
import { HourlyStrip } from "@/components/hourly-strip"
import { DailyForecast } from "@/components/daily-forecast"
import { FavoritesList } from "@/components/favorites-list"
import { SaveFavoriteButton } from "@/components/save-favorite-button"
import { WeatherMap } from "@/components/weather-map"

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
  // The one piece of shared state. The search box is the only thing that
  // changes it; everything below is derived from it.
  const [city, setCity] = useState<CitySearchResult>(DEFAULT_CITY)

  // A new city means new URLs, and new URLs mean new requests. Both start
  // at once, so all sections show their skeletons together during a switch.
  // Two requests, not one: if one fails, only its own sections show an error.
  const coords = new URLSearchParams({ lat: String(city.lat), lon: String(city.lon) })
  const current = useApi<CurrentWeather>(`/api/weather?${coords}`)
  // One forecast request feeds two sections: the hourly strip and the
  // 5-day list are both derived from the same 40 readings.
  const forecast = useApi<ForecastResponse>(`/api/forecast?${coords}`)

  // Is the displayed city saved? Same rule as the database's unique
  // constraint: name + country. The id is what the button needs to remove it.
  const savedFavorite = favorites?.find(
    (f) => f.city_name === city.name && (f.country ?? "") === city.country,
  )

  return (
    <div className="flex flex-col gap-6">
      <CitySearch onSelect={setCity} />
      <FavoritesList favorites={favorites} selected={city} onSelect={setCity} />
      <CurrentWeatherCard
        city={city}
        state={current.state}
        onRetry={current.retry}
        action={
          // key: a new city gets a fresh button, so an old message
          // ("Този град вече е запазен") never sticks to the next city.
          <SaveFavoriteButton key={`${city.lat},${city.lon}`} city={city} savedId={savedFavorite?.id ?? null} />
        }
      />
      <HourlyStrip state={forecast.state} onRetry={forecast.retry} />
      <DailyForecast state={forecast.state} onRetry={forecast.retry} />
      <WeatherMap lat={city.lat} lon={city.lon} />
    </div>
  )
}
