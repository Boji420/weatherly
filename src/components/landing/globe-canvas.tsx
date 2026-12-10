"use client"

// The dotted globe (build spec H1), drawn with `cobe` (Shu Ding, MIT): a
// tiny WebGL library that paints a sphere of dots from a built-in world
// map, plus coloured markers. It has no clock of its own: every frame,
// WE call globe.update({ phi }) with a new rotation. That makes pausing
// simple: we just stop calling it.
//
// What runs when:
// - Nothing at first. The library is only downloaded (dynamic import)
//   when the section comes within 400px of the screen, so the rest of
//   the page never waits for it.
// - While the section is on screen: a slow sway around Sofia, up to 60°
//   each way, one full sway every 40 s. The sway follows a sine curve,
//   so it slows down smoothly at each end and never jerks. Sofia never
//   turns more than 60° away, so the labels never all disappear.
//   In a narrow window (phones, tablets) the sway is made smaller, so no
//   label is ever cut off by the window's edge: fitSway() below works
//   out how far the globe may turn from the window's width and each
//   label's real size, and is run again whenever the size changes.
// - Off screen: the frame loop stops (IntersectionObserver), so a globe
//   nobody can see costs nothing.
// - Paused with the button (bottom right, same as the orbit's): the loop
//   stops where it is and carries on from the same spot when played
//   again. The stars behind it stop too (globals.css, data-paused).
// - Reduced motion: drawn once, standing still, and no button.
//
// The city labels are HTML, not part of the picture. Each marker has an
// id; cobe keeps an invisible "anchor" on its dot and the browser's CSS
// anchor positioning pins the label to it (globals.css, .globe-label),
// so labels travel with their dots and fade out round the back.
//
// Colours come from CSS variables (globals.css, "The globe") and are
// read again when the theme changes, so the globe follows light/dark.

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { useTheme } from "next-themes"
import type createGlobe from "cobe"
import { loops, prefersReducedMotion } from "@/lib/motion"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { PauseIcon, PlayIcon } from "./marquee-controls"

type Globe = ReturnType<typeof createGlobe>

export type GlobeMarker = {
  name: string
  lat: number
  lon: number
  tempC: number
}

export type GlobeLabel = {
  id: string // ASCII, used in the anchor's CSS name, e.g. "sofia"
  name: string
  lat: number
  lon: number
  tempLabel: string // "2°"
  icon: string
}

// Markers at or above this temperature are warm (peach), below it cool.
const WARM_FROM_C = 15
// Tilt towards the viewer so the northern hemisphere, where most of the
// marquee cities are, faces us (radians).
const THETA = 0.3

// cobe's rotation for "this longitude faces the viewer" (checked in the
// browser: Sofia's anchor sits at 50% across, on the front, at the start).
function phiFacing(longitude: number): number {
  return -Math.PI / 2 - (longitude * Math.PI) / 180
}
const SOFIA_LON = 23.32
// The sway at most: 60° each way from Sofia.
const MAX_SWAY_DEG = 60
// cobe draws the sphere with a radius of 0,4 × the canvas width (checked
// against the labels' measured positions).
const RADIUS_PER_WIDTH = 0.4
// How close a label may come to the window's edge, in px.
const EDGE_MARGIN = 16
// The label's icon is centred on the dot (globals.css: translate -20px),
// so a label reaches 20px left of its dot and the rest to the right.
const LABEL_LEFT_OF_DOT = 20
// 30 redraws a second (a frame comes every ~16.7ms at 60Hz; the 1ms
// margin stops a slightly early frame from being skipped).
const GLOBE_FRAME_MS = 1000 / 30 - 1

export function GlobeCanvas({ markers, labels }: { markers: GlobeMarker[]; labels: GlobeLabel[] }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const globeRef = useRef<Globe | null>(null)
  const { resolvedTheme } = useTheme()
  const [paused, setPaused] = useState(false)
  // The button lives outside the effect below, so it reaches the loop
  // through these refs: one says "paused", one holds play() and stop().
  const pausedRef = useRef(false)
  const loopRef = useRef<{ play: () => void; stop: () => void } | null>(null)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const reduced = prefersReducedMotion()
    const labelElements = [...stage.querySelectorAll<HTMLElement>(".globe-label")]
    let sway = fitSway()
    let phi = phiFacing(sway.centre)
    // Time spent swaying so far. It only grows while the globe is on
    // screen, so it picks up where it stopped.
    let swayMs = 0
    let frame = 0
    let lastTime = 0
    let onScreen = false
    let cancelled = false
    let loading = false

    function size() {
      const width = canvas!.offsetWidth
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      return { width: width * ratio, height: width * ratio, devicePixelRatio: ratio }
    }

    // Measure the window and the labels that are showing, then ask
    // fitSway() how far the globe may turn.
    function fitSway() {
      return swayThatFits(
        labels
          .map((label, index) => ({ label, width: labelElements[index]?.offsetWidth ?? 0 }))
          .filter(({ width }) => width > 0) // hidden labels (phones) measure 0
          .map(({ label, width }) => ({ lat: label.lat, lon: label.lon, left: LABEL_LEFT_OF_DOT, right: width - LABEL_LEFT_OF_DOT })),
        canvas!.offsetWidth * RADIUS_PER_WIDTH,
        stage!.offsetWidth / 2,
      )
    }

    function tick(time: number) {
      frame = requestAnimationFrame(tick)
      // Redraw at most 30 times a second: still smooth at this slow speed,
      // for half the work of every frame.
      if (lastTime && time - lastTime < GLOBE_FRAME_MS) return
      if (lastTime) swayMs += time - lastTime
      lastTime = time
      phi = phiFacing(sway.centre + sway.range * Math.sin((swayMs / loops.globeSwayMs) * Math.PI * 2))
      globeRef.current?.update({ phi })
    }
    function play() {
      if (reduced || pausedRef.current || frame || !onScreen || !globeRef.current) return
      lastTime = 0
      frame = requestAnimationFrame(tick)
    }
    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
    }

    loopRef.current = { play, stop }

    async function load() {
      loading = true
      const { default: create } = await import("cobe")
      if (cancelled) return
      const palette = readPalette(stage!)
      globeRef.current = create(canvas!, {
        ...size(),
        phi,
        theta: THETA,
        dark: 1,
        diffuse: 1.2,
        mapSamples: window.innerWidth < 640 ? 10_000 : 16_000,
        mapBrightness: 6,
        mapBaseBrightness: 0.1,
        markerElevation: 0.01,
        baseColor: palette.dots,
        glowColor: palette.glow,
        markerColor: palette.cool,
        markers: allMarkers(markers, labels, palette),
      })
      stage!.dataset.ready = "true"
      if (onScreen) play()
    }

    // Two watchers: one downloads and draws the globe a little before
    // the section arrives (400px early), the other turns it only while it
    // is actually on screen, so it starts with Europe facing you.
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !loading) void load()
      },
      { rootMargin: "400px 0px" },
    )
    loader.observe(stage)
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false
      if (onScreen) play()
      else stop()
    })
    observer.observe(stage)

    const resizer = new ResizeObserver(() => {
      sway = fitSway()
      globeRef.current?.update({ ...size(), phi })
    })
    resizer.observe(canvas)

    return () => {
      cancelled = true
      loader.disconnect()
      observer.disconnect()
      resizer.disconnect()
      stop()
      loopRef.current = null
      globeRef.current?.destroy()
      globeRef.current = null
    }
  }, [markers, labels])

  // The button was pressed: stop the loop, or start it again from the
  // same point of the sway.
  useEffect(() => {
    pausedRef.current = paused
    if (paused) loopRef.current?.stop()
    else loopRef.current?.play()
  }, [paused])

  const pauseLabel = paused ? "Пусни анимацията" : "Спри анимацията"

  // Theme switched: read the colours again (after the new theme's class
  // is on <html>) and repaint.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const id = requestAnimationFrame(() => {
      const palette = readPalette(stage)
      globeRef.current?.update({
        baseColor: palette.dots,
        glowColor: palette.glow,
        markerColor: palette.cool,
        markers: allMarkers(markers, labels, palette),
      })
    })
    return () => cancelAnimationFrame(id)
  }, [resolvedTheme, markers, labels])

  return (
    <div ref={stageRef} className="globe-stage absolute inset-0" data-paused={paused || undefined}>
      {/* The canvas's parent must be positioned: cobe places the label
          anchors inside it, in % of its size. */}
      <div className="absolute top-0 left-1/2 aspect-square w-[520px] -translate-x-1/2 sm:w-[1100px]">
        <canvas ref={canvasRef} aria-hidden="true" className="size-full" />
      </div>

      <div className="globe-labels">
        {labels.map((label, index) => (
          <div
            key={label.id}
            aria-hidden="true"
            className={`globe-label flex items-center gap-1.5 ${index > 0 ? "max-sm:hidden" : ""}`}
            style={
              {
                positionAnchor: `--cobe-${label.id}`,
                "--globe-visible": `var(--cobe-visible-${label.id}, 0)`,
              } as CSSProperties
            }
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-on-sky/25 bg-night/70 dark:bg-surface/80">
              <WeatherIcon icon={label.icon} label="" className="size-8" />
            </span>
            <span className="rounded-pill bg-on-sky px-2.5 py-1 text-[13px] leading-none font-medium whitespace-nowrap text-night">
              {label.name} {label.tempLabel}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-pressed={paused}
        aria-label={pauseLabel}
        title={pauseLabel}
        className="absolute right-0 bottom-6 z-20 inline-flex size-8 items-center justify-center rounded-full border border-on-sky/25 bg-night/70 text-on-sky/70 transition-colors dark:bg-surface/80 motion-ui hover:text-on-sky motion-reduce:hidden"
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </div>
  )
}

// How far the globe may sway so every label stays inside the window.
//
// Seen from the front, a city's distance from the middle of the globe is
// radius × cos(latitude) × sin(its longitude − the longitude facing us).
// For each label that distance must keep the whole label inside the
// window, which gives a range of "facing" longitudes; the sway uses the
// range all labels agree on, never more than 60° either side of Sofia.
// Returns the middle of that range and how far to go each way (degrees).
export function swayThatFits(
  labels: { lat: number; lon: number; left: number; right: number }[],
  radius: number,
  halfWindow: number,
): { centre: number; range: number } {
  const toDeg = 180 / Math.PI
  let from = SOFIA_LON - MAX_SWAY_DEG
  let to = SOFIA_LON + MAX_SWAY_DEG
  for (const label of labels) {
    const reach = radius * Math.cos((label.lat * Math.PI) / 180)
    const clamp = (value: number) => Math.min(Math.max(value, -1), 1)
    const lowest = clamp((-halfWindow + label.left + EDGE_MARGIN) / reach)
    const highest = clamp((halfWindow - label.right - EDGE_MARGIN) / reach)
    from = Math.max(from, label.lon - Math.asin(highest) * toDeg)
    to = Math.min(to, label.lon - Math.asin(lowest) * toDeg)
  }
  // Too narrow for any sway (shouldn't happen at 375px and up): stand still
  // at the best middle point.
  if (from > to) return { centre: (from + to) / 2, range: 0 }
  return { centre: (from + to) / 2, range: (to - from) / 2 }
}

type Rgb = [number, number, number]
type Palette = { dots: Rgb; glow: Rgb; warm: Rgb; cool: Rgb }

// The globe's colours for the current theme, from globals.css.
function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element)
  const read = (name: string) => hexToRgb(style.getPropertyValue(name))
  return { dots: read("--globe-dots"), glow: read("--globe-glow"), warm: read("--globe-warm"), cool: read("--globe-cool") }
}

// One marker per city, warm or cool by its temperature and slightly
// bigger the warmer it is (0.012 at -10° or below, 0.024 at 30° and up).
// Plus one invisible marker (size 0) per label, which only exists to
// carry the id cobe turns into a CSS anchor.
function allMarkers(markers: GlobeMarker[], labels: GlobeLabel[], palette: Palette) {
  return [
    ...markers.map((marker) => ({
      location: [marker.lat, marker.lon] as [number, number],
      size: 0.012 + Math.min(Math.max((marker.tempC + 10) / 40, 0), 1) * 0.012,
      color: marker.tempC >= WARM_FROM_C ? palette.warm : palette.cool,
    })),
    ...labels.map((label) => ({
      location: [label.lat, label.lon] as [number, number],
      size: 0,
      id: label.id,
    })),
  ]
}

// "#60a5fa" -> [0.376, 0.647, 0.98]: cobe wants colours as 0-1 numbers.
function hexToRgb(value: string): Rgb {
  const hex = value.trim().replace("#", "")
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex
  const number = Number.parseInt(full, 16)
  if (Number.isNaN(number)) return [1, 1, 1]
  return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255]
}
