"use client"

import { useEffect, useState } from "react"
import type { SavedFavorite } from "@/types/database"
import type { CurrentWeather } from "@/types/weather"

// The current weather of every saved city, for the sidebar list and the
// phone's city chips (spec J2). Fetched ONCE here and shared by both, so
// a city is never asked for twice.
//
// - One request per favourite to our own /api/weather (cached on the
//   server for 10 minutes, the same cache the main card uses).
// - All of them at the same time; each one settles on its own (the
//   Promise.allSettled idea): one slow or failed city never holds up or
//   breaks the others.
// - 4 seconds at most per request. A city that failed or ran out of time
//   simply shows its name without a temperature: never a made-up number.

const TIMEOUT_MS = 4_000

export type FavoriteWeather =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; data: CurrentWeather }

export function useFavoriteWeather(favorites: SavedFavorite[]): Record<string, FavoriteWeather> {
  const [results, setResults] = useState<Record<string, FavoriteWeather>>({})

  // Only refetch when the SET of places changes, not on every render.
  const key = favorites.map((f) => `${f.id}:${f.lat},${f.lon}`).join("|")

  useEffect(() => {
    const controller = new AbortController()
    const list = key ? key.split("|") : []

    for (const entry of list) {
      const [id, coords] = entry.split(":") as [string, string]
      const [lat, lon] = coords.split(",") as [string, string]
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)])
      fetch(`/api/weather?${new URLSearchParams({ lat, lon })}`, { signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("failed")
          const data = (await response.json()) as CurrentWeather
          setResults((old) => ({ ...old, [id]: { status: "loaded", data } }))
        })
        .catch(() => {
          // Cancelled because the list changed or the page closed: say nothing.
          if (controller.signal.aborted) return
          setResults((old) => ({ ...old, [id]: { status: "failed" } }))
        })
    }
    return () => controller.abort()
  }, [key])

  return results
}
