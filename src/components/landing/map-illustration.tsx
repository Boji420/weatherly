"use client"

// The drawn weather map on the landing (Part F item 9, spec K). NOT the
// Ventusky map, which is far too heavy for the landing page: a picture
// of the idea, with the three example cities and their live temperatures.
//
// The base is a real map: the outlines of Bulgaria and its neighbours
// from Natural Earth (public domain), turned once into SVG paths in
// bulgaria-map-data.ts. No map library runs in the browser. Bulgaria is
// filled with dots like the globe, the neighbours are fainter, and the
// sea is the darker area around them, so the coastline shows. The pins
// sit at each city's real coordinates in the same projection.
//
// Three layers, like the dashboard's map:
// - Температура: a warm-to-cool colour field (south warm, north cool);
// - Валежи: soft rain areas with ragged, radar-like edges;
// - Вятър: curved streamlines, like a wind map's flow lines (review fix
//   14), with brighter streaks riding on them. The whole layer drifts
//   east with a transform only (CSS, .map-wind-flow) and stops under
//   reduced motion.
// In the bento card it is a still picture: the dots, the soft lines and
// the city pins only. No rain areas there (live review: on a small card
// they read as real radar data), and no tabs (the card itself is a
// button). In the map panel the tabs work (aria-pressed), and the layers
// cross-fade (opacity). Both carry the "Илюстрация" caption.

import { useId, useState } from "react"
import type { CityWeather } from "@/lib/landing-data"
import { degrees } from "@/lib/format"
import { BULGARIA_PATH, MAP_PINS, NEIGHBOURS_PATH } from "./bulgaria-map-data"

const LAYERS = ["Температура", "Валежи", "Вятър"] as const
type Layer = (typeof LAYERS)[number]

// "slice" crops it like a photo on narrow screens instead of squashing
// it. Bulgaria stays inside the middle ~420 units, still visible on a
// phone after the crop.

// Wind: each streamline is a gentle wave across the map, y = y0 +
// A·sin(2πx/400 + phase). Every wave repeats each 400 units, and the
// drawing runs from 0 to 2400, so sliding the layer left by 1200 (three
// waves) loops without a seam. The streaks are short pieces of the same
// waves, every 200 units, drawn brighter.
const WAVE = 400
const FLOW_ROWS = Array.from({ length: 9 }, (_, row) => ({
  y0: 34 + row * 47,
  amplitude: 12 + (row % 3) * 7,
  phase: row * 0.9,
  offset: (row * 70) % 200,
}))
function flowY(row: (typeof FLOW_ROWS)[number], x: number): number {
  return row.y0 + row.amplitude * Math.sin((2 * Math.PI * x) / WAVE + row.phase)
}
function flowPath(row: (typeof FLOW_ROWS)[number], from: number, to: number, step: number): string {
  const points: string[] = []
  for (let x = from; x <= to + 0.01; x += step) points.push(`${x.toFixed(0)},${flowY(row, x).toFixed(1)}`)
  return `M${points.join(" L")}`
}
const STREAMLINES = FLOW_ROWS.map((row) => flowPath(row, -40, 2440, 20))
const STREAKS = FLOW_ROWS.flatMap((row, index) =>
  Array.from({ length: 12 }, (_, k) => {
    const start = k * 200 + row.offset
    const length = 60 + ((index * 7 + k * 13) % 4) * 16
    return flowPath(row, start, start + length, 8)
  }),
)

export function MapIllustration({ cities, interactive = false }: { cities: CityWeather[]; interactive?: boolean }) {
  const [layer, setLayer] = useState<Layer>("Валежи")
  // The card and its panel both draw this map: unique ids for the SVG
  // patterns and filters, so neither borrows the other's.
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "")
  const show = (name: Layer) => ({ opacity: layer === name ? 1 : 0 })

  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="size-full">
        <defs>
          {/* Dot matrix, like the globe: one small light dot per cell. */}
          <pattern id={`map-dots-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.6" style={{ fill: "var(--on-sky)" }} />
          </pattern>
          <radialGradient id={`map-rain-${uid}`}>
            <stop offset="0%" style={{ stopColor: "var(--sky-blue)" }} stopOpacity="0.55" />
            <stop offset="60%" style={{ stopColor: "var(--sky-violet)" }} stopOpacity="0.28" />
            <stop offset="100%" style={{ stopColor: "var(--sky-violet)" }} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`map-heat-${uid}`} x1="0" y1="1" x2="0.35" y2="0">
            <stop offset="0%" style={{ stopColor: "var(--sky-peach)" }} stopOpacity="0.7" />
            <stop offset="45%" style={{ stopColor: "var(--sky-pink)" }} stopOpacity="0.45" />
            <stop offset="100%" style={{ stopColor: "var(--sky-blue)" }} stopOpacity="0.55" />
          </linearGradient>
          {/* Ragged edges for the rain areas, like a radar picture. */}
          <filter id={`map-ragged-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="40" />
          </filter>
        </defs>

        {/* Base map. Sea: the darker area everywhere. Land is drawn over
            it slightly lighter, with a thin outline, so the coast shows. */}
        <rect width="1200" height="440" style={{ fill: "var(--night)" }} fillOpacity="0.35" />
        <g style={{ stroke: "var(--on-sky)" }} strokeLinejoin="round">
          <path d={NEIGHBOURS_PATH} style={{ fill: "var(--on-sky)" }} fillOpacity="0.05" strokeOpacity="0.22" strokeWidth="1" />
          <path d={NEIGHBOURS_PATH} fill={`url(#map-dots-${uid})`} stroke="none" opacity="0.14" />
          <path d={BULGARIA_PATH} style={{ fill: "var(--on-sky)" }} fillOpacity="0.08" strokeOpacity="0.6" strokeWidth="1.5" />
          <path d={BULGARIA_PATH} fill={`url(#map-dots-${uid})`} stroke="none" opacity="0.7" />
        </g>

        <g className="map-layer" style={show("Температура")}>
          <rect width="1200" height="440" fill={`url(#map-heat-${uid})`} />
        </g>

        <g className="map-layer" style={show("Валежи")}>
          <g fill="none" style={{ stroke: "var(--on-sky)" }} strokeOpacity="0.14" strokeWidth="1.5">
            <path d="M-20 120 C 200 60, 380 160, 600 110 S 980 40, 1220 100" />
            <path d="M-20 200 C 180 150, 420 250, 640 190 S 1000 130, 1220 180" />
            <path d="M-20 300 C 240 250, 440 360, 700 300 S 1020 240, 1220 290" />
            <path d="M-20 390 C 260 350, 520 430, 760 380 S 1060 340, 1220 370" />
          </g>
          {interactive && (
            <g filter={`url(#map-ragged-${uid})`}>
              <ellipse cx="330" cy="170" rx="170" ry="95" fill={`url(#map-rain-${uid})`} />
              <ellipse cx="640" cy="120" rx="130" ry="70" fill={`url(#map-rain-${uid})`} />
              <ellipse cx="930" cy="330" rx="190" ry="90" fill={`url(#map-rain-${uid})`} />
            </g>
          )}
        </g>

        {/* Only drawn while visible: a hidden layer must not keep moving. */}
        {interactive && layer === "Вятър" && (
          <g className="map-layer" style={show("Вятър")}>
            <g className="map-wind-flow" fill="none" style={{ stroke: "var(--on-sky)" }} strokeLinecap="round" strokeLinejoin="round">
              {STREAMLINES.map((d, i) => (
                <path key={`line-${i}`} d={d} strokeOpacity="0.16" strokeWidth="1.25" />
              ))}
              {STREAKS.map((d, i) => (
                <path key={`streak-${i}`} d={d} strokeOpacity="0.6" strokeWidth="2.25" />
              ))}
            </g>
          </g>
        )}

        {MAP_PINS.map((spot) => {
          const city = cities.find((entry) => entry.name === spot.name)
          if (!city) return null
          const label = `${spot.name} ${degrees(city.weather.tempC)}`
          const width = label.length * 8.6 + 24
          // Varna is on the coast near the edge: its label goes on the left
          // of the pin, so the phone crop does not cut it off.
          const left = spot.x > 700
          const pillX = left ? spot.x - 16 - width : spot.x + 16
          return (
            <g key={spot.name}>
              <circle cx={spot.x} cy={spot.y} r="5" style={{ fill: "var(--on-sky)" }} />
              <circle cx={spot.x} cy={spot.y} r="11" fill="none" style={{ stroke: "var(--on-sky)" }} strokeOpacity="0.4" />
              <rect x={pillX} y={spot.y - 15} width={width} height="30" rx="15" style={{ fill: "var(--on-sky)" }} fillOpacity="0.16" />
              <text x={pillX + 12} y={spot.y + 5} fontSize="15" fontWeight="600" style={{ fill: "var(--on-sky)" }}>
                {label}
              </text>
            </g>
          )
        })}
      </svg>

      {interactive && (
        <div role="group" aria-label="Илюстрация" className="absolute top-4 left-4 flex gap-1 rounded-pill bg-night/55 p-1 backdrop-blur-sm sm:top-5 sm:left-5">
          {LAYERS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={layer === name}
              onClick={() => setLayer(name)}
              className="rounded-pill px-3.5 py-1.5 text-[13px] font-semibold text-on-sky transition-colors motion-ui aria-pressed:bg-on-sky aria-pressed:text-night"
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <p className="absolute bottom-4 left-4 rounded-pill bg-night/55 px-3 py-1 text-[12px] font-medium text-on-sky sm:bottom-5 sm:left-5">
        Илюстрация
      </p>
    </div>
  )
}
