"use client"

// The logged-in user's favourite cities.
//
// The list itself comes from the server (app/dashboard/page.tsx reads it
// while building the page). Each entry then loads its own current
// temperature through our existing /api/weather route.
//
// Cost: one request per favourite when the list first appears, and never
// again on re-renders (useApi only fetches when its URL changes). On the
// server each of those is cached for 10 minutes per city, and it is the
// SAME cache the big weather card uses: clicking a favourite whose
// temperature is already shown costs OpenWeatherMap nothing extra.

import { useOptimistic, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { removeFavorite } from "@/app/dashboard/actions"
import type { SavedFavorite } from "@/types/database"
import type { CitySearchResult, CurrentWeather } from "@/types/weather"
import { useApi } from "@/lib/use-api"
import { degrees } from "@/lib/format"
import { SectionError } from "@/components/section-error"
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors"

type Props = {
  favorites: SavedFavorite[] | null // null = the server could not read them
  selected: CitySearchResult
  onSelect: (city: CitySearchResult) => void
}

export function FavoritesList({ favorites, selected, onSelect }: Props) {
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
    <section
      aria-labelledby="favorites-heading"
      className="rounded-2xl border border-border p-5 sm:p-6"
    >
      <h2 id="favorites-heading" className="text-lg font-semibold">
        Любими градове
      </h2>

      <div className="mt-3">
        {favorites === null ? (
          // The server read failed. "Retry" re-runs the page's server code.
          <SectionError message={GENERIC_ERROR_MESSAGE} onRetry={() => router.refresh()} />
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted">
            Все още нямате запазени градове. Потърсете град и го запазете.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((favorite) => (
              <FavoriteItem
                key={favorite.id}
                favorite={favorite}
                isSelected={
                  favorite.city_name === selected.name &&
                  (favorite.country ?? "") === selected.country
                }
                onSelect={onSelect}
                onRemove={handleRemove}
              />
            ))}
          </ul>
        )}
        {message && (
          <p role="status" className="mt-3 text-sm">
            {message}
          </p>
        )}
      </div>
    </section>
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

  return (
    <li
      className={`flex items-center rounded-xl border ${
        isSelected ? "border-accent" : "border-border"
      }`}
    >
      {/* The whole left part is one button: easy to hit on a phone. */}
      <button
        type="button"
        onClick={() =>
          onSelect({ name: favorite.city_name, country, lat: favorite.lat, lon: favorite.lon })
        }
        aria-current={isSelected ? "true" : undefined}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-l-xl px-3 py-2.5 text-left hover:bg-surface"
      >
        <span className="min-w-0 truncate">
          <span className="font-medium">{favorite.city_name}</span>
          {country && <span className="ml-1.5 text-sm text-muted">{country}</span>}
        </span>
        <span className="shrink-0 tabular-nums">
          {state.status === "loading" && (
            <>
              <span className="sr-only">Зареждане…</span>
              <span
                aria-hidden="true"
                className="inline-block h-4 w-8 rounded bg-surface-strong align-middle motion-safe:animate-pulse"
              />
            </>
          )}
          {state.status === "loaded" && (
            <span className="font-semibold">{degrees(state.data.tempC)}</span>
          )}
          {state.status === "error" && (
            <span className="text-xs text-muted">{state.message}</span>
          )}
        </span>
      </button>

      {/* Retry sits outside the select button: a button inside a button is
          not allowed in HTML. Only shown when the temperature failed. */}
      {state.status === "error" && (
        <button
          type="button"
          onClick={retry}
          className="shrink-0 px-2 text-xs font-medium underline underline-offset-4"
        >
          Опитайте отново
        </button>
      )}

      <button
        type="button"
        onClick={() => onRemove(favorite)}
        aria-label={`Премахни ${favorite.city_name} от любими`}
        className="flex size-11 shrink-0 items-center justify-center rounded-r-xl text-muted hover:bg-surface hover:text-foreground"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  )
}
