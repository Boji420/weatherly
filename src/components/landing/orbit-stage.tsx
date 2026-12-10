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
// The switching is a timer here: every 8 s the next city tab becomes
// active. It holds while the mouse is over the card or keyboard focus is
// inside it, so nothing changes under someone who is reading. Then:
// the cover sky crossfades (600 ms), the 3 table rows fade and slide up
// 8px one after another (300 ms, 60 ms apart), then the bubbles swap.
// Those are CSS animations that run when React puts in the new rows.
//
// Pause (WCAG 2.2.2): one button stops both the orbit and the timer.
// Reduced motion: the icons stand still, there is no timer and no pause
// button; the tabs are buttons at all times, so anyone can switch city.

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react"
import { loops } from "@/lib/motion"
import type { PaintFamily } from "@/lib/sky"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { PaintedSky } from "./painted-sky"
import { PauseIcon, PlayIcon } from "./marquee-controls"

export type DayTag = {
  label: string
  tone: "sun" | "cloud" | "rain" | "snow" | "storm" | "fog"
}

export type OrbitScenario = {
  name: string
  icon: string // the city's current OpenWeatherMap icon code
  paint: PaintFamily // which painted sky goes on the cover
  days: { date: string; label: string; tag: DayTag; range: string }[]
  question: string
  answer: string | null // null when tomorrow is missing from the forecast
}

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

// Row and bubble timings of one switch (spec G1).
const ROW_STAGGER_MS = 60
const BUBBLES_DELAY_MS = 300 + 2 * ROW_STAGGER_MS

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"
function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function OrbitStage({ scenarios }: { scenarios: OrbitScenario[] }) {
  // Which city is shown, and which one was shown before it (its cover
  // stays underneath while the new one fades in on top).
  const [view, setView] = useState<{ active: number; previous: number | null }>({ active: 0, previous: null })
  const [paused, setPaused] = useState(false)
  // Mouse over the card / keyboard focus inside it: hold the switching.
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  )

  function show(index: number) {
    setView((current) => (current.active === index ? current : { active: index, previous: current.active }))
  }

  useEffect(() => {
    if (paused || hovered || focused || reduced || scenarios.length < 2) return
    const timer = window.setInterval(() => {
      setView((current) => ({ active: (current.active + 1) % scenarios.length, previous: current.active }))
    }, loops.orbitScenarioMs)
    return () => window.clearInterval(timer)
  }, [paused, hovered, focused, reduced, scenarios.length])

  const scenario = scenarios[view.active] ?? scenarios[0]
  if (!scenario) return null
  const previous = view.previous === null ? null : scenarios[view.previous]
  const pauseLabel = paused ? "Пусни анимацията" : "Спри анимацията"

  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[730px] sm:h-[480px]" data-paused={paused || undefined}>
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
        className="orbit-card absolute top-0 left-1/2 z-10 flex h-full w-[300px] -translate-x-1/2 flex-col overflow-hidden rounded-lg bg-surface sm:w-[391px]">
        <div aria-hidden="true" className="relative h-[120px] shrink-0 overflow-hidden sm:h-36">
          {previous && previous !== scenario && (
            <div key={`cover-${view.previous}`} className="absolute inset-0">
              <PaintedSky paint={previous.paint} />
            </div>
          )}
          <div key={`cover-${view.active}`} className="sky-fade-in absolute inset-0">
            <PaintedSky paint={scenario.paint} />
          </div>
        </div>

        <div className="flex flex-1 flex-col px-5 pt-4 sm:px-6 sm:pt-5">
          <div className="flex items-center gap-2.5">
            <WeatherIcon icon={scenario.icon} label="" className="size-9 sm:size-10" />
            <h3 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-foreground sm:text-[32px]">
              {scenario.name}
            </h3>
          </div>

          <div className="mt-3 flex gap-0.5 sm:gap-1">
            {scenarios.map((item, index) => (
              <button
                key={item.name}
                type="button"
                onClick={() => show(index)}
                aria-pressed={index === view.active}
                className={`rounded-sm px-2 py-1 text-[13px] font-medium sm:px-2.5 sm:text-[14px] transition-colors motion-ui ${
                  index === view.active ? "bg-surface-strong text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>

          <table className="mt-3 w-full text-left text-[14px]">
            <thead>
              <tr className="h-[29px] text-muted">
                <th scope="col" className="font-normal">Ден</th>
                <th scope="col" className="font-normal">Времето</th>
              </tr>
            </thead>
            <tbody key={view.active}>
              {scenario.days.map((day, index) => (
                <tr
                  key={day.date}
                  className="orbit-swap-in h-[29px] border-t border-border"
                  style={{ "--swap-delay": `${index * ROW_STAGGER_MS}ms` } as CSSProperties}
                >
                  <td className="pr-3 text-foreground first-letter:uppercase">{day.label}</td>
                  <td className="text-muted">
                    <span className="orbit-tag" data-tone={day.tag.tone}>
                      {day.tag.label}
                    </span>
                    <span className="ml-2 tabular-nums">{day.range}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {/* The two bubbles, overlapping the card's lower edge. */}
      {scenario.answer && (
        <div key={`bubbles-${view.active}`}>
          <p
            className="orbit-bubble orbit-swap-in absolute bottom-10 left-0 z-20 max-w-[210px] sm:bottom-9 sm:max-w-[290px]"
            style={{ "--swap-delay": `${BUBBLES_DELAY_MS}ms` } as CSSProperties}
          >
            {scenario.question}
          </p>
          <p
            className="orbit-bubble orbit-swap-in absolute right-0 -bottom-6 z-20 max-w-[230px] sm:right-2 sm:-bottom-5 sm:max-w-[305px]"
            style={{ "--swap-delay": `${BUBBLES_DELAY_MS + ROW_STAGGER_MS * 2}ms` } as CSSProperties}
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
        className="absolute right-0 -bottom-20 inline-flex size-8 items-center justify-center rounded-full border border-border text-muted transition-colors motion-ui hover:text-foreground motion-reduce:hidden"
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </div>
  )
}
