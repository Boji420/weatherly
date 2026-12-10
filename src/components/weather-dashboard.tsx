"use client"

// The interactive part of /dashboard (dashboard v2, spec Part J). It runs
// in the browser because it remembers which city is selected and changes
// when the visitor picks another one.
//
// The auth check is NOT here. It stays in the server component
// (app/dashboard/page.tsx), which only renders this after getUser() has
// confirmed who the visitor is.
//
// Division of work: this component owns the shared state (the selected
// city, the favourites list as shown, whether the drawer is open) and
// fetches the data for the selected city. The sidebar, the top bar and
// the cards only draw what they are given.

import { useCallback, useOptimistic, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { AirQuality, CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import type { SavedFavorite } from "@/types/database"
import { removeFavorite } from "@/app/dashboard/actions"
import { useApi } from "@/lib/use-api"
import { useFavoriteWeather } from "@/lib/use-favorite-weather"
import { CitySearch } from "@/components/city-search"
import { SaveFavoriteButton } from "@/components/save-favorite-button"
import { WeatherMap } from "@/components/weather-map"
import { Sidebar } from "@/components/dashboard/sidebar"
import { TopBar } from "@/components/dashboard/top-bar"
import { CityChips } from "@/components/dashboard/city-chips"
import { SidebarGlobe } from "@/components/dashboard/sidebar-globe"
import { CityNow } from "@/components/dashboard/city-now"
import { CurrentCard } from "@/components/dashboard/current-card"
import { HourlyCard } from "@/components/dashboard/hourly-card"
import { DailyCard } from "@/components/dashboard/daily-card"
import { AirCard } from "@/components/dashboard/air-card"
import { WindCard } from "@/components/dashboard/wind-card"
import { SunMoonCard } from "@/components/dashboard/sun-moon-card"
import { DetailsCard } from "@/components/dashboard/details-card"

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
  email: string
}

export function WeatherDashboard({ favorites, email }: Props) {
  const router = useRouter()
  // The selected city. The search, the sidebar and the chips change it;
  // everything else is derived from it.
  const [city, setCity] = useState<CitySearchResult>(DEFAULT_CITY)
  // The sidebar as a drawer (tablet) / sheet (phone).
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // A new city means new URLs, and new URLs mean new requests. Both start
  // at once. Two requests, not one: if one fails, only its own cards show
  // an error.
  const coords = new URLSearchParams({ lat: String(city.lat), lon: String(city.lon) })
  const current = useApi<CurrentWeather>(`/api/weather?${coords}`)
  const forecast = useApi<ForecastResponse>(`/api/forecast?${coords}`)
  // Air quality has its own request (spec J0, J11): if it fails, only its
  // card shows an error.
  const air = useApi<AirQuality>(`/api/air?${coords}`)

  // The last reading that arrived, for any city: keeps the big number
  // rolling from the old value to the new one during a switch. (React's
  // documented pattern for remembering a value from an earlier render.)
  const [lastReading, setLastReading] = useState<CurrentWeather | null>(null)
  if (current.state.status === "loaded" && current.state.data !== lastReading) {
    setLastReading(current.state.data)
  }
  const heldTempC = current.state.status === "error" ? null : (lastReading?.tempC ?? null)

  // Favourites. Removal is optimistic: the row disappears at once; if the
  // server says no, React puts it back and we show why.
  const [, startTransition] = useTransition()
  const [removeMessage, setRemoveMessage] = useState<string | null>(null)
  const [shownFavorites, hideOptimistically] = useOptimistic(
    favorites ?? [],
    (list: SavedFavorite[], removedId: string) => list.filter((f) => f.id !== removedId),
  )
  function handleRemove(favorite: SavedFavorite) {
    setRemoveMessage(null)
    startTransition(async () => {
      hideOptimistically(favorite.id)
      const result = await removeFavorite(favorite.id)
      if (!result.ok) setRemoveMessage(result.error)
    })
  }
  const favoriteWeather = useFavoriteWeather(shownFavorites)

  // Is the displayed city saved? Same rule as the database's unique
  // constraint: name + country.
  const savedFavorite = favorites?.find((f) => f.city_name === city.name && (f.country ?? "") === city.country)

  return (
    // .dash-v2: the dashboard's own surfaces and the navy dark theme
    // (globals.css 17). Desktop: sidebar column + content column.
    <div className="dash-v2 flex min-h-dvh flex-1 bg-dash-page text-foreground lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <Sidebar
        open={menuOpen}
        onClose={closeMenu}
        favorites={favorites === null ? null : shownFavorites}
        weather={favoriteWeather}
        selected={city}
        onSelect={setCity}
        onRemove={handleRemove}
        message={removeMessage}
        onRetryList={() => router.refresh()}
        email={email}
        globe={
          <SidebarGlobe
            markers={shownFavorites.map((f) => {
              const w = favoriteWeather[f.id]
              return { key: f.id, lat: f.lat, lon: f.lon, tempC: w?.status === "loaded" ? w.data.tempC : null }
            })}
            active={{ lat: city.lat, lon: city.lon, tempC: current.state.status === "loaded" ? current.state.data.tempC : null }}
          />
        }
      />

      <div className="mx-auto flex w-full max-w-[1440px] min-w-0 flex-col px-4 pb-12 sm:px-5">
        <TopBar
          search={<CitySearch onSelect={setCity} />}
          place={
            <CityNow
              name={city.name}
              country={city.country}
              timezoneOffset={current.state.status === "loaded" ? current.state.data.timezoneOffset : null}
            />
          }
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <div className="mb-4 empty:hidden sm:mb-0">
          <CityChips favorites={shownFavorites} weather={favoriteWeather} selected={city} onSelect={setCity} />
        </div>

        <main className="dash-grid">
          <CurrentCard
            city={city}
            state={current.state}
            forecast={forecast.state}
            heldTempC={heldTempC}
            onRetry={current.retry}
            saveButton={
              // key: a new city gets a fresh button, so an old message never
              // sticks to the next city.
              <SaveFavoriteButton key={`${city.lat},${city.lon}`} city={city} savedId={savedFavorite?.id ?? null} />
            }
          />
          <WeatherMap lat={city.lat} lon={city.lon} />
          <HourlyCard forecast={forecast.state} cityKey={`${city.lat},${city.lon}`} onRetry={forecast.retry} />
          <DailyCard forecast={forecast.state} current={current.state} onRetry={forecast.retry} />
          <AirCard air={air.state} onRetry={air.retry} />
          <WindCard state={current.state} cityKey={`${city.lat},${city.lon}`} onRetry={current.retry} />
          <SunMoonCard state={current.state} onRetry={current.retry} />
          <DetailsCard state={current.state} onRetry={current.retry} />
        </main>
      </div>
    </div>
  )
}
