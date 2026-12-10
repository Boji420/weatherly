"use client"

// The logged-in user's favourite cities, as a glass card with one small
// "window on the sky" per city: each shows the city, its condition and
// temperature on a mini sky of ITS OWN weather (spec DESIGN DIRECTION,
// dashboard item 7). Clicking one shows it on the dashboard.
//
// The list itself comes from the server (app/dashboard/page.tsx reads it
// while building the page). Each entry then loads its own current weather
// through our existing /api/weather route.
//
// Cost: one request per favourite when the list first appears, and never
// again on re-renders (useApi only fetches when its URL changes). On the
// server each of those is cached for 10 minutes per city, and it is the
// SAME cache the big weather block uses: clicking a favourite whose
// weather is already shown costs OpenWeatherMap nothing extra.

import { useOptimistic, useState, useTransition, type CSSProperties } from "react"
import { useRouter } from "next/navigation"
import { removeFavorite } from "@/app/dashboard/actions"
import type { SavedFavorite } from "@/types/database"
import type { CitySearchResult, CurrentWeather } from "@/types/weather"
import { useApi } from "@/lib/use-api"
import { degrees } from "@/lib/format"
import { skyFor, skyGradient, skyShade } from "@/lib/sky"
import { SectionError } from "@/components/section-error"
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors"
import { GlassCard } from "@/components/weather-ios/glass-card"

type Props = {
  favorites: SavedFavorite[] | null // null = the server could not read them
  selected: CitySearchResult
  onSelect: (city: CitySearchResult) => void
  className?: string
}

export function FavoritesList({ favorites, selected, onSelect, className }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  // Optimistic removal: the row disappears the moment you click, without
  // waiting for the database. If the server then says no, React puts it
  // back automatically and we show why.
  const [shown, hideOptimistically] = useOptimistic(
    favorites ?? [],
    (list: SavedFavorite[], removedId: string) => list.filter((f) => f.id !== removedId),
  )

  function handleRemove(favorite: SavedFavorite) {
    setMessage(null)
    startTransition(async () => {
      hideOptimistically(favorite.id)
      const result = await removeFavorite(favorite.id)
      if (!result.ok) setMessage(result.error)
    })
  }

  return (
    <GlassCard label="Любими градове" icon={<StarIcon />} headingId="favorites-heading" className={className}>
      {favorites === null ? (
        // The server read failed. "Retry" re-runs the page's server code.
        <SectionError message={GENERIC_ERROR_MESSAGE} onRetry={() => router.refresh()} />
      ) : shown.length === 0 ? (
        <p className="type-small text-muted">Все още нямате запазени градове. Потърсете град и го запазете.</p>
      ) : (
        // Phones and tablets: two side by side; the desktop side column:
        // one under another.
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          {shown.map((favorite) => (
            <FavoriteItem
              key={favorite.id}
              favorite={favorite}
              isSelected={favorite.city_name === selected.name && (favorite.country ?? "") === selected.country}
              onSelect={onSelect}
              onRemove={handleRemove}
            />
          ))}
        </ul>
      )}
      {message && (
        <p role="status" className="mt-3 type-small">
          {message}
        </p>
      )}
    </GlassCard>
  )
}

type ItemProps = {
  favorite: SavedFavorite
  isSelected: boolean
  onSelect: (city: CitySearchResult) => void
  onRemove: (favorite: SavedFavorite) => void
}

function FavoriteItem({ favorite, isSelected, onSelect, onRemove }: ItemProps) {
  const coords = new URLSearchParams({ lat: String(favorite.lat), lon: String(favorite.lon) })
  const { state, retry } = useApi<CurrentWeather>(`/api/weather?${coords}`)
  const country = favorite.country ?? ""
  // Its own sky once its weather is known; the neutral sky before that.
  const sky = state.status === "loaded" ? skyFor(state.data.icon) : null
  const background = sky ? skyGradient(sky) : "var(--ios-sky-neutral)"

  return (
    <li
      className="relative isolate flex min-h-18 items-stretch overflow-hidden rounded-lg text-on-sky"
      style={{ backgroundImage: background, "--shade-k": skyShade(sky) } as CSSProperties}
    >
      {/* Shade over the mini sky so the white text stays readable, deeper
          on pale skies (snow, fog) via --shade-k; see lib/sky.ts. */}
      <span aria-hidden="true" className="mini-sky-shade absolute inset-0 -z-10" />
      {/* The chosen city: a white ring, drawn as its own top layer so the
          shade can never cover it. */}
      {isSelected && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 rounded-lg ring-2 ring-on-sky ring-inset" />
      )}

      {/* The whole left part is one button: easy to hit on a phone. */}
      <button
        type="button"
        onClick={() => onSelect({ name: favorite.city_name, country, lat: favorite.lat, lon: favorite.lon })}
        aria-current={isSelected ? "true" : undefined}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 py-2.5 pl-4 text-left transition-colors motion-ui hover:bg-on-sky/10"
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[17px] leading-snug font-semibold">
            {favorite.city_name}
            {country && <span className="ml-1.5 text-[13px] font-medium">{country}</span>}
          </span>
          <span className="truncate type-small first-letter:uppercase">
            {state.status === "loaded" && state.data.description}
            {state.status === "error" && state.message}
          </span>
        </span>
        <span className="shrink-0 text-[28px] leading-none font-light tracking-[-0.03em]">
          {state.status === "loading" && (
            <>
              <span className="sr-only">Зареждане…</span>
              <span aria-hidden="true" className="block h-7 w-12 rounded-md bg-on-sky/25 motion-safe:animate-pulse" />
            </>
          )}
          {state.status === "loaded" && degrees(state.data.tempC)}
        </span>
      </button>

      {/* Retry sits outside the select button: a button inside a button is
          not allowed in HTML. Only shown when the weather failed. */}
      {state.status === "error" && (
        <button type="button" onClick={retry} className="shrink-0 px-2 type-small underline underline-offset-4">
          Опитайте отново
        </button>
      )}

      <button
        type="button"
        onClick={() => onRemove(favorite)}
        aria-label={`Премахни ${favorite.city_name} от любими`}
        className="flex w-11 shrink-0 items-center justify-center transition-colors motion-ui hover:bg-on-sky/15"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  )
}

function StarIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8L10 2.5z" />
    </svg>
  )
}
