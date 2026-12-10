"use client"

// The dashboard's background: the sky of the selected city (spec DESIGN
// DIRECTION, dashboard item 1).
//
// What decides the sky: OpenWeatherMap's icon code, e.g. "04n". The
// digits say the weather (clouds), the letter says day or night, which
// OpenWeatherMap works out from that city's own sunrise and sunset.
// lib/sky.ts turns the code into one of 14 skies (7 kinds x day/night).
//
// It is a picture behind the page, nothing more: `fixed` (it stays put
// while the page scrolls over it), behind everything (-z-10), hidden from
// screen readers and from clicks.
//
// Crossfade: when the city changes, the new sky is drawn ON TOP of the
// old one and fades in (opacity only). When the fade has finished, the
// old layer is removed. So there are at most two skies at any moment.

import { useState, type AnimationEvent, type CSSProperties } from "react"
import { skyGradient, skyShade, type Sky, type SkyFamily } from "@/lib/sky"
import { seededRandom } from "@/lib/seeded-random"

type SkyBackgroundProps = {
  // null = no reading yet (first load) or the reading failed: a neutral sky.
  sky: Sky | null
}

// "rain-night", or "neutral". Used as the layer's identity.
type LayerKey = string

function layerKey(sky: Sky | null): LayerKey {
  return sky ? `${sky.family}-${sky.isNight ? "night" : "day"}` : "neutral"
}

export function SkyBackground({ sky }: SkyBackgroundProps) {
  const key = layerKey(sky)
  // The skies currently drawn, oldest first. Normally just one.
  const [layers, setLayers] = useState<{ key: LayerKey; sky: Sky | null }[]>([{ key, sky }])

  // A new sky? Add it on top, keeping only the one that is showing now
  // beneath it. (Adjusting state while rendering is React's recommended
  // way to react to a changed prop, instead of an effect.)
  if (layers[layers.length - 1]?.key !== key) {
    setLayers([...layers.slice(-1), { key, sky }])
  }

  function handleFadeEnd(event: AnimationEvent<HTMLDivElement>, doneKey: LayerKey) {
    // Animations inside the layer (stars, rain) also report here; only
    // the layer's own fade counts.
    if (event.target !== event.currentTarget) return
    setLayers((current) => (current[current.length - 1]?.key === doneKey ? current.slice(-1) : current))
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {layers.map((layer, index) => (
        <div
          key={layer.key}
          className={`absolute inset-0 ${index > 0 ? "sky-fade-in" : ""}`}
          style={
            {
              backgroundImage: layer.sky ? skyGradient(layer.sky) : "var(--ios-sky-neutral)",
              "--shade-k": skyShade(layer.sky), // deeper shade on pale skies
            } as CSSProperties
          }
          onAnimationEnd={(event) => handleFadeEnd(event, layer.key)}
        >
          {layer.sky && <WeatherLayer family={layer.sky.family} isNight={layer.sky.isNight} />}
          {/* Keeps the white text at the top readable (globals.css). */}
          <div className="dash-sky-shade absolute inset-0" />
        </div>
      ))}
    </div>
  )
}

// --- The moving parts ------------------------------------------------------
// All of it is transform/opacity animation in CSS (globals.css section 16).
// Positions come from a fixed seed, so the server and the browser draw the
// same picture. Reduced motion: clouds and stars stand still, rain and
// snow are not drawn.

const CLOUDS: Record<SkyFamily, number> = {
  clear: 0,
  partly: 2,
  cloudy: 4,
  rain: 3,
  storm: 3,
  snow: 3,
  fog: 4,
}

function WeatherLayer({ family, isNight }: { family: SkyFamily; isNight: boolean }) {
  const showStars = isNight && (family === "clear" || family === "partly")
  const rainCount = family === "rain" ? 45 : family === "storm" ? 70 : 0
  return (
    <>
      {showStars && <Stars />}
      <Clouds count={CLOUDS[family]} fog={family === "fog"} dim={isNight} />
      {rainCount > 0 && <Rain count={rainCount} />}
      {family === "snow" && <Snow />}
    </>
  )
}

function Stars() {
  const random = seededRandom(11)
  return (
    <>
      {Array.from({ length: 60 }, (_, index) => {
        const size = random() < 0.8 ? 1 : 2
        return (
          <span
            key={index}
            className="star absolute rounded-pill bg-on-sky"
            style={
              {
                left: `${random() * 100}%`,
                top: `${random() * 70}%`, // the upper part of the sky
                width: size,
                height: size,
                "--twinkle-duration": `${3 + random() * 3}s`,
                "--twinkle-delay": `${random() * -6}s`,
              } as CSSProperties
            }
          />
        )
      })}
    </>
  )
}

function Clouds({ count, fog, dim }: { count: number; fog: boolean; dim: boolean }) {
  const random = seededRandom(23)
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        // Fog: long low bands. Clouds: big ovals in the upper half.
        const width = fog ? 90 + random() * 40 : 40 + random() * 30 // vw
        const height = fog ? 18 + random() * 10 : 16 + random() * 10 // vh
        return (
          <span
            key={index}
            className="sky-cloud"
            style={
              {
                width: `${width}vw`,
                height: `${height}vh`,
                left: `${random() * 100 - width / 2}vw`,
                top: fog ? `${20 + index * 18}vh` : `${-6 + random() * 40}vh`,
                opacity: (fog ? 0.22 : 0.14) * (dim ? 0.6 : 1),
                "--cloud-duration": `${40 + random() * 30}s`,
                "--cloud-delay": `${random() * -40}s`,
              } as CSSProperties
            }
          />
        )
      })}
    </>
  )
}

function Rain({ count }: { count: number }) {
  const random = seededRandom(5)
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="rain-drop"
          style={
            {
              left: `${random() * 108}%`,
              height: `${50 + random() * 40}px`,
              opacity: 0.35 + random() * 0.35,
              "--drop-duration": `${0.8 + random() * 0.6}s`,
              "--drop-delay": `${random() * -2}s`,
            } as CSSProperties
          }
        />
      ))}
    </>
  )
}

function Snow() {
  const random = seededRandom(9)
  return (
    <>
      {Array.from({ length: 60 }, (_, index) => {
        const size = 2 + random() * 3
        return (
          <span
            key={index}
            className="snow-flake"
            style={
              {
                left: `${random() * 100}%`,
                width: size,
                height: size,
                opacity: 0.5 + random() * 0.4,
                "--flake-duration": `${9 + random() * 8}s`,
                "--flake-delay": `${random() * -17}s`,
                "--flake-sway": `${random() * 8 - 4}vw`,
              } as CSSProperties
            }
          />
        )
      })}
    </>
  )
}
