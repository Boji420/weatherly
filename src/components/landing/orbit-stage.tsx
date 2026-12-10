"use client"

// The moving part of "Weatherly знае какво прави времето." (spec G1):
// the city card, the 12 orbiting icons, the two bubbles, the pause button.
//
// The orbit is pure CSS (globals.css, "Weather orbit"), Notion's exact
// keyframes: each icon swings round a circle while staying upright (the
// same trick as the hero's sky ribbon), one lap every 64 s. Each icon
// starts at its own angle, 30° apart, so the 12 are evenly spaced. The
// ring is stretched 1.1x sideways into a slight oval; each icon is
// squeezed back so it stays round. The icons sit BEHIND the card, so the
// card stays readable and they glide out from behind its sides.
//
// The card is the dashboard's real current-weather card (Part J), with
// the city chips above it as tabs. The switching is a timer here: every
// 8 s the next city tab becomes active. It holds while the mouse is over
// the card or keyboard focus is inside it, so nothing changes under
// someone who is reading. On a switch the card does what it does on the
// dashboard: the text fades in again and the temperature rolls from the
// old city's number to the new one. Then the two bubbles swap.
//
// Pause (WCAG 2.2.2): one button stops both the orbit and the timer.
// Reduced motion: the icons stand still, there is no timer and no pause
// button; the tabs are buttons at all times, so anyone can switch city.

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react"
import type { CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import { loops } from "@/lib/motion"
import { CurrentCard } from "@/components/dashboard/current-card"
import { PauseIcon, PlayIcon } from "./marquee-controls"

export type OrbitScenario = {
  city: CitySearchResult
  weather: CurrentWeather
  forecast: ForecastResponse
  question: string
  answer: string | null // null when tomorrow is missing from the forecast
}

const noop = () => {}

// The 12 orbiting icons (Meteocons, MIT), each with its own small fixed
// tilt so they look hand-placed. Every third one is a squircle.
const ORBIT_ICONS: { name: string; tilt: number }[] = [
  { name: "clear-day", tilt: -6 },
  { name: "partly-cloudy-day", tilt: 4 },
  { name: "cloudy", tilt: -3 },
  { name: "overcast-day", tilt: 7 },
  { name: "drizzle", tilt: -8 },
  { name: "rain", tilt: 2 },
  { name: "thunderstorms-day", tilt: 6 },
  { name: "snow", tilt: -5 },
  { name: "fog-day", tilt: 3 },
  { name: "wind", tilt: -7 },
  { name: "clear-night", tilt: 5 },
  { name: "sunrise", tilt: -2 },
]
// Phones show only the first 8, spread evenly round the ring.
const PHONE_ICON_COUNT = 8

// The bubbles come in after the card's text (spec G1 timings).
const BUBBLE_STAGGER_MS = 120
const BUBBLES_DELAY_MS = 420

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"
function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function OrbitStage({ scenarios }: { scenarios: OrbitScenario[] }) {
  // Which city is shown.
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  // Mouse over the card / keyboard focus inside it: hold the switching.
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  )

  useEffect(() => {
    if (paused || hovered || focused || reduced || scenarios.length < 2) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % scenarios.length)
    }, loops.orbitScenarioMs)
    return () => window.clearInterval(timer)
  }, [paused, hovered, focused, reduced, scenarios.length])

  const scenario = scenarios[active] ?? scenarios[0]
  if (!scenario) return null
  const pauseLabel = paused ? "Пусни анимацията" : "Спри анимацията"

  return (
    <div className="relative mx-auto h-[480px] w-full max-w-[730px] sm:h-[500px]" data-paused={paused || undefined}>
      {/* The ring of icons: decoration only. */}
      <div aria-hidden="true" className="weather-orbit absolute top-1/2 left-1/2">
        {ORBIT_ICONS.map((icon, index) => (
          <div
            key={icon.name}
            className={`weather-orbit-item ${index >= PHONE_ICON_COUNT ? "max-sm:hidden" : ""}`}
            style={
              {
                "--a-lg": `${90 - (index * 360) / ORBIT_ICONS.length}deg`,
                "--a-sm": `${90 - (index * 360) / PHONE_ICON_COUNT}deg`,
              } as CSSProperties
            }
          >
            <div
              className={`weather-orbit-bubble flex size-full items-center justify-center ${index % 3 === 2 ? "rounded-[27.5%]" : "rounded-full"}`}
              style={{ "--tilt": `${icon.tilt}deg` } as CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/icons/meteocons/still/${icon.name}.svg`} alt="" className="size-11" decoding="async" />
            </div>
          </div>
        ))}
      </div>

      {/* The card: the one readable thing on the stage. */}
      <article
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true)
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          // Still inside the card (Tab to the next tab button): keep holding.
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
        }}
        className="dash-v2 dash-static absolute top-0 left-1/2 z-10 flex h-full w-full max-w-[343px] -translate-x-1/2 flex-col gap-3 rounded-lg text-foreground sm:w-[391px] sm:max-w-none sm:border sm:border-dash-line sm:bg-dash-page sm:p-3 sm:shadow-dash">
        {/* The tabs, drawn like the dashboard's city chips. */}
        <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {scenarios.map((item, index) => (
            <button
              key={item.city.name}
              type="button"
              onClick={() => setActive(index)}
              aria-pressed={index === active}
              className="flex h-9 shrink-0 items-center rounded-pill border border-dash-line bg-dash-card px-3 text-[13px] font-medium whitespace-nowrap transition-colors motion-ui hover:text-foreground aria-pressed:border-accent aria-pressed:text-accent sm:px-3.5 sm:text-[14px]"
            >
              {item.city.name}
            </button>
          ))}
        </div>

        {/* The dashboard's card, filling the rest of the height. */}
        <div className="flex min-h-0 flex-1 flex-col [&>section]:flex-1">
          <CurrentCard
            city={scenario.city}
            state={{ status: "loaded", data: scenario.weather }}
            forecast={{ status: "loaded", data: scenario.forecast }}
            heldTempC={scenario.weather.tempC}
            onRetry={noop}
            saveButton={null}
            headingLevel="h3"
          />
        </div>
      </article>

      {/* The two bubbles, under the card (just touching its lower edge), so they never cover a reading. */}
      {scenario.answer && (
        <div key={`bubbles-${active}`}>
          <p
            className="orbit-bubble orbit-swap-in absolute -bottom-8 left-0 z-20 max-w-[210px] sm:max-w-[290px]"
            style={{ "--swap-delay": `${BUBBLES_DELAY_MS}ms` } as CSSProperties}
          >
            {scenario.question}
          </p>
          <p
            className="orbit-bubble orbit-swap-in absolute right-0 -bottom-[100px] z-20 max-w-[230px] sm:right-2 sm:-bottom-[92px] sm:max-w-[305px]"
            style={{ "--swap-delay": `${BUBBLES_DELAY_MS + BUBBLE_STAGGER_MS}ms` } as CSSProperties}
          >
            {scenario.answer}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-pressed={paused}
        aria-label={pauseLabel}
        title={pauseLabel}
        className="absolute right-0 -bottom-36 inline-flex size-8 items-center justify-center rounded-full border border-border text-muted transition-colors motion-ui hover:text-foreground motion-reduce:hidden"
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </div>
  )
}
