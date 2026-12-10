"use client"

// Interactive weather map: Ventusky's official, free embed in an iframe.
//
// An iframe is a window onto another website inside our page. Ventusky's
// map runs entirely on Ventusky's side (its own code, data and servers); we
// only choose what it shows by building the address: where (lat;lon;zoom)
// and which layer. It never sees our API key or anything about the user.
//
// loading="lazy": the browser only loads the map when it is about to scroll
// into view. The map is heavy (its own scripts and map tiles); on phones
// it sits below the forecast, so it waits until the visitor gets there.
//
// Dashboard v2 (spec J6): the map fills its card, with the three layer
// tabs floating as pills at its top-left. A new city changes the address,
// so the map re-centres on it. Ventusky draws its own legend and controls;
// we add none of our own.

import { useState, useSyncExternalStore } from "react"
import { cardPlacement } from "@/components/dashboard/dash-card"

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

type Props = { lat: number; lon: number; className?: string }

export function WeatherMap({ lat, lon, className }: Props) {
  const [layer, setLayer] = useState<LayerId>("temperature-2m")
  const [unlocked, setUnlocked] = useState(false)
  const isTouch = useIsTouch()

  // Two decimals is about 1 km: plenty for a map at zoom 7.
  const src =
    `https://embed.ventusky.com/?p=${lat.toFixed(2)};${lon.toFixed(2)};${ZOOM}` +
    `&l=${layer}&w=soft`

  // The card's heading "Карта" is for screen readers (the map speaks for
  // itself on screen); the layer tabs are a group named after it.
  return (
    <section
      aria-labelledby="map-heading"
      style={cardPlacement("map")}
      className={`dash-rise flex min-w-0 flex-col rounded-lg border border-dash-line bg-dash-card p-2 shadow-dash ${className ?? ""}`}
    >
      <h2 id="map-heading" className="sr-only">
        Карта
      </h2>
      <div className="relative h-[300px] overflow-hidden rounded-md bg-dash-raised sm:h-[400px] xl:h-auto xl:min-h-[360px] xl:flex-1">
        <iframe
          src={src}
          title="Интерактивна карта на времето от Ventusky"
          loading="lazy"
          // Do not tell Ventusky which page of ours embedded it.
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full border-0"
        />

        <div
          role="group"
          aria-labelledby="map-heading"
          className="absolute top-3 left-3 z-10 flex rounded-pill border border-dash-line bg-dash-card/90 p-1 shadow-dash backdrop-blur-sm"
        >
          {LAYERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayer(id)}
              aria-pressed={layer === id}
              className={`rounded-pill px-3 py-1.5 text-[13px] font-medium transition-colors motion-ui ${
                layer === id ? "bg-foreground text-background" : "text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* On touch screens a map swallows every swipe, so the page could
            not be scrolled past it. Until the visitor taps, this cover sits
            on top and lets swipes scroll the page instead. */}
        {isTouch && !unlocked && (
          <button
            type="button"
            onClick={() => setUnlocked(true)}
            className="absolute inset-0 flex items-end justify-center p-4"
          >
            <span className="glass rounded-pill px-4 py-2 type-small text-foreground">
              Докоснете, за да разгледате картата
            </span>
          </button>
        )}
      </div>

      <p className="px-2 pt-2 pb-1 text-xs text-muted">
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
