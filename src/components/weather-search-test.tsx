"use client"

// TEMPORARY weather search (Day 1). It exists only to prove the data pipe
// works: browser -> our /api/weather -> OpenWeatherMap -> back.
// Moved out of src/app/page.tsx on Day 2 so the dashboard can use it too.
// Replaced by the real dashboard on Day 3.

import { useState, type FormEvent } from "react"
import type { CurrentWeather } from "@/types/weather"
import { errorMessageFor, GENERIC_ERROR_MESSAGE } from "@/lib/errors"

// The page is always in exactly one of these states. Because each state
// carries only the data that makes sense for it, we cannot accidentally
// show an old error next to new weather.
type ViewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; weather: CurrentWeather }

export function WeatherSearchTest() {
  const [city, setCity] = useState("")
  const [view, setView] = useState<ViewState>({ status: "idle" })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    const query = city.trim()
    if (!query) return

    setView({ status: "loading" })
    try {
      const params = new URLSearchParams({ city: query })
      const response = await fetch(`/api/weather?${params}`)
      const body: unknown = await response.json()

      if (!response.ok) {
        setView({ status: "error", message: errorMessageFor(body) })
        return
      }
      // Our own route guarantees this shape (it validated the upstream data
      // and built a CurrentWeather), so here we can state the type.
      setView({ status: "loaded", weather: body as CurrentWeather })
    } catch {
      // The request never completed, e.g. the user's connection dropped.
      setView({ status: "error", message: GENERIC_ERROR_MESSAGE })
    }
  }

  return (
    <div className="flex flex-col gap-6">

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor="city" id="city-label" className="text-sm">
          Търсене на градове
        </label>
        <div className="flex gap-2">
          <input
            id="city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="flex-1 rounded border border-border-strong bg-transparent px-3 py-2"
            autoComplete="off"
          />
          {/* Icon button: its accessible name comes from the label above,
              because BULGARIAN-COPY.md has no separate button text yet. */}
          <button
            type="submit"
            aria-labelledby="city-label"
            disabled={view.status === "loading"}
            className="rounded border border-border-strong px-3 py-2 disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
          </button>
        </div>
      </form>

      {/* aria-live makes screen readers announce the result when it changes */}
      <section aria-live="polite">
        {view.status === "loading" && <p>Зареждане…</p>}

        {view.status === "error" && (
          <p role="alert" className="text-foreground">
            {view.message}
          </p>
        )}

        {view.status === "loaded" && (
          <div className="flex items-center gap-4">
            {/* Plain <img> on purpose: next/image would need extra config
                for an external domain, and this page is thrown away. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://openweathermap.org/img/wn/${view.weather.icon}@2x.png`}
              alt={view.weather.description}
              width={100}
              height={100}
            />
            <div>
              <p className="text-lg font-medium">
                {view.weather.city}
                {view.weather.country && `, ${view.weather.country}`}
              </p>
              <p className="text-4xl">{Math.round(view.weather.tempC)}°</p>
              <p>{view.weather.description}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
