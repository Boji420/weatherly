"use client"

// Light rain streaks or falling snowflakes over the current-weather card
// (spec J5), only when the city's weather really is rain or snow.
// Cloudy skies need none: the painted sky's clouds already drift.
//
// Plain CSS animation of small <span>s (globals.css, "Weather
// particles"): 48 streaks or 36 flakes, under the spec's 60. Each one
// only moves (transform), so the browser does no layout or repainting.
// Their spread and timing come from a fixed formula, not Math.random, so
// the server and the browser draw the same thing.
// - Off screen: paused (IntersectionObserver sets data-paused).
// - Reduced motion: not shown at all (CSS).

import { useEffect, useRef } from "react"

const COUNT = { rain: 48, snow: 36 } as const

export function WeatherParticles({ kind }: { kind: "rain" | "snow" }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const layer = ref.current
    if (!layer) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) delete layer.dataset.paused
      else layer.dataset.paused = "true"
    })
    observer.observe(layer)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className="weather-particles pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: COUNT[kind] }, (_, i) => (
        <span
          key={i}
          className={kind === "rain" ? "particle-rain" : "particle-snow"}
          style={{
            left: `${(i * 37 + 11) % 100}%`,
            animationDelay: `${-((i * 0.173) % 1) * (kind === "rain" ? 0.9 : 9)}s`,
            animationDuration: `${kind === "rain" ? 0.75 + ((i * 7) % 5) * 0.06 : 7 + ((i * 5) % 6)}s`,
            opacity: 0.35 + ((i * 13) % 10) / 25,
          }}
        />
      ))}
    </div>
  )
}
