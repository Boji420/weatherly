"use client"

// Phones only (spec J1): the saved cities as a row of chips right under
// the top bar, scrolling sideways. One tap switches the dashboard. The
// full list (with remove buttons) is in the "Моите градове" sheet.

import type { SavedFavorite } from "@/types/database"
import type { CitySearchResult } from "@/types/weather"
import type { FavoriteWeather } from "@/lib/use-favorite-weather"
import { degrees } from "@/lib/format"

type Props = {
  favorites: SavedFavorite[]
  weather: Record<string, FavoriteWeather>
  selected: CitySearchResult
  onSelect: (city: CitySearchResult) => void
}

// `phoneOnly` (default): hidden from 640px, where the sidebar takes over.
// The landing's phone preview turns it off: its phone is drawn on a wide
// screen, where the breakpoint would hide the chips.
export function CityChips({ favorites, weather, selected, onSelect, phoneOnly = true }: Props & { phoneOnly?: boolean }) {
  if (favorites.length === 0) return null
  return (
    <nav aria-label="Моите градове" className={`-mx-4 overflow-x-auto px-4 [scrollbar-width:none] ${phoneOnly ? "sm:hidden" : ""}`}>
      <ul className="flex w-max gap-2">
        {favorites.map((favorite) => {
          const country = favorite.country ?? ""
          const isActive = favorite.city_name === selected.name && country === selected.country
          const state = weather[favorite.id]
          return (
            <li key={favorite.id}>
              <button
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => onSelect({ name: favorite.city_name, country, lat: favorite.lat, lon: favorite.lon })}
                className="flex h-9 items-center gap-2 rounded-pill border border-dash-line bg-dash-card px-3.5 text-[14px] font-medium whitespace-nowrap transition-colors motion-ui aria-[current]:border-accent aria-[current]:text-accent"
              >
                {favorite.city_name}
                {state?.status === "loaded" && <span className="text-[13px] tabular-nums">{degrees(state.data.tempC)}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
