"use client"

// Interactive weather map: Ventusky's official, free embed in an iframe.
//
// An iframe is a window onto another website inside our page. Ventusky's
// map runs entirely on Ventusky's side (its own code, data and servers); we
// only choose what it shows by building the address: where (lat;lon;zoom)
// and which layer. It never sees our API key or anything about the user.
//
// loading="lazy": the browser only loads the map when it is about to scroll
// into view. The map is heavy (its own scripts and map tiles), and it sits
// at the bottom of the dashboard, so lazy loading keeps it from slowing down
// the first view and from dragging the Lighthouse score down.

import { useState, useSyncExternalStore } from "react"

// Ventusky's own layer ids, as they appear in its URL (?l=...).
// Verified on ventusky.com (Day 4) by switching layers and reading the
// l= value and page title. The plan's shorter "rain" and "wind" are not
// recognised by Ventusky.
const LAYERS = [
  { id: "temperature-2m", label: "Температура" },
  { id: "rain-3h", label: "Валежи" }, // "Precipitation - 3 hours"
  { id: "wind-10m", label: "Вятър" }, // "Wind speed - 10 m above ground"
] as const
type LayerId = (typeof LAYERS)[number]["id"]

const ZOOM = 7 // roughly a country-sized view around the city

// True on phones and tablets: no hover, coarse (finger) pointer. On the
// server we cannot know, so we assume "not touch" there.
const TOUCH_QUERY = "(hover: none) and (pointer: coarse)"
function subscribe(onChange: () => void) {
  const mq = window.matchMedia(TOUCH_QUERY)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}
function useIsTouch() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(TOUCH_QUERY).matches,
    () => false,
  )
}

type Props = { lat: number; lon: number }

export function WeatherMap({ lat, lon }: Props) {
  const [layer, setLayer] = useState<LayerId>("temperature-2m")
  const [unlocked, setUnlocked] = useState(false)
  const isTouch = useIsTouch()

  // Two decimals is about 1 km: plenty for a map at zoom 7.
  const src =
    `https://embed.ventusky.com/?p=${lat.toFixed(2)};${lon.toFixed(2)};${ZOOM}` +
    `&l=${layer}&w=soft`

  return (
    <section
      aria-labelledby="map-heading"
      className="rounded-2xl border border-border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="map-heading" className="text-lg font-semibold">
          Карта
        </h2>
        <div role="group" aria-labelledby="map-heading" className="flex rounded-full border border-border p-0.5">
          {LAYERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayer(id)}
              aria-pressed={layer === id}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                layer === id ? "bg-surface-strong text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4 h-[360px] overflow-hidden rounded-xl bg-surface sm:h-[440px]">
        <iframe
          src={src}
          title="Интерактивна карта на времето от Ventusky"
          loading="lazy"
          // Do not tell Ventusky which page of ours embedded it.
          referrerPolicy="no-referrer"
          className="size-full border-0"
        />

        {/* On touch screens a map swallows every swipe, so the page could
            not be scrolled past it. Until the visitor taps, this cover sits
            on top and lets swipes scroll the page instead. */}
        {isTouch && !unlocked && (
          <button
            type="button"
            onClick={() => setUnlocked(true)}
            className="absolute inset-0 flex items-end justify-center bg-background/40 p-4"
          >
            <span className="rounded-full bg-background px-4 py-2 text-sm font-medium shadow">
              Докоснете, за да разгледате картата
            </span>
          </button>
        )}
      </div>

      <p className="mt-2 text-xs text-muted">
        Карта:{" "}
        <a
          href="https://www.ventusky.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Ventusky
        </a>
      </p>
    </section>
  )
}
