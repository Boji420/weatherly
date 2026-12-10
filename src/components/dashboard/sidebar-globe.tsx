"use client"

// The small globe in the sidebar (spec J3, Bozhidar's "3D planet"). The
// same library (cobe, MIT) and colours as the landing page's globe.
//
// - Markers: the user's saved cities, peach at 15° and above, blue below
//   (the landing's rule). The city on screen is bigger, with a pulsing
//   ring (an HTML ring pinned to its dot with CSS anchor positioning, like
//   the landing's labels).
// - Switching city: the globe turns to face the new city, eased over
//   1.2 s (slow at the start and the end). Always the short way round.
// - At rest: a gentle sway, 15° either side of the city, 40 s a sway.
// - Paused whenever it is not on screen: scrolled away, or the drawer /
//   sheet it lives in is closed (then it is moved off screen, so the same
//   IntersectionObserver notices).
// - Reduced motion: no sway and no turning animation; it jumps to face
//   the city.
// It is the only cobe globe on the dashboard (the landing's is another
// page).

import { useEffect, useRef, type CSSProperties } from "react"
import { useTheme } from "next-themes"
import type createGlobe from "cobe"
import { loops, prefersReducedMotion } from "@/lib/motion"
import { phiFacing, readGlobePalette, type GlobePalette } from "@/lib/globe"

type Globe = ReturnType<typeof createGlobe>
export type SidebarGlobeMarker = { key: string; lat: number; lon: number; tempC: number | null }

const WARM_FROM_C = 15
const TURN_MS = 1200
const SWAY_RADIANS = (15 * Math.PI) / 180
const FRAME_MS = 1000 / 30 - 1 // 30 redraws a second, like the landing globe
// Up/down tilt follows the city's latitude, but never tilted so far that
// the globe shows mostly a pole.
const MAX_THETA = 0.75

// cobe's tilt for "this latitude faces the viewer".
function thetaFacing(latitude: number): number {
  return Math.max(-MAX_THETA, Math.min(MAX_THETA, (latitude * Math.PI) / 180))
}
// Smooth start and end (cubic ease-in-out).
function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

type Active = { lat: number; lon: number; tempC: number | null }
type Props = { markers: SidebarGlobeMarker[]; active: Active }

export function SidebarGlobe({ markers, active }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const globeRef = useRef<Globe | null>(null)
  // Where the globe is turned, and the turn in progress (if any).
  const view = useRef({ phi: phiFacing(active.lon), theta: thetaFacing(active.lat) })
  const turn = useRef<{ from: { phi: number; theta: number }; to: { phi: number; theta: number }; start: number } | null>(null)
  const swayMs = useRef(0)
  // The latest props, for the globe's first drawing (which happens later,
  // once cobe has downloaded).
  const markersRef = useRef(markers)
  const activeRef = useRef(active)
  useEffect(() => {
    markersRef.current = markers
    activeRef.current = active
  })
  const { resolvedTheme } = useTheme()

  // Create the globe once, start/stop its loop with visibility.
  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    const reduced = prefersReducedMotion()
    let frame = 0
    let last = 0
    let cancelled = false

    function tick(time: number) {
      frame = requestAnimationFrame(tick)
      if (last && time - last < FRAME_MS) return
      if (last) swayMs.current += time - last
      last = time
      const current = turn.current
      if (current) {
        const t = Math.min((time - current.start) / TURN_MS, 1)
        const k = easeInOut(t)
        view.current = {
          phi: current.from.phi + (current.to.phi - current.from.phi) * k,
          theta: current.from.theta + (current.to.theta - current.from.theta) * k,
        }
        if (t === 1) turn.current = null
      }
      const sway = SWAY_RADIANS * Math.sin((swayMs.current / loops.globeSwayMs) * Math.PI * 2)
      globeRef.current?.update({ phi: view.current.phi + sway, theta: view.current.theta })
    }
    const play = () => {
      if (reduced || frame || !globeRef.current) return
      last = 0
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    let onScreen = false
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false
      if (onScreen) play()
      else stop()
    })
    observer.observe(stage)

    void import("cobe").then(({ default: create }) => {
      if (cancelled) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const size = canvas.offsetWidth * ratio
      const palette = readGlobePalette(stage)
      const look = globeLook(stage)
      globeRef.current = create(canvas, {
        width: size,
        height: size,
        devicePixelRatio: ratio,
        phi: view.current.phi,
        theta: view.current.theta,
        ...look,
        diffuse: 1.2,
        mapSamples: 9_000,
        mapBaseBrightness: 0.1,
        baseColor: palette.dots,
        glowColor: palette.glow,
        markerColor: palette.cool,
        markers: toCobeMarkers(markersRef.current, activeRef.current, palette),
      })
      stage.dataset.ready = "true"
      if (onScreen) play()
    })

    return () => {
      cancelled = true
      observer.disconnect()
      stop()
      globeRef.current?.destroy()
      globeRef.current = null
    }
  }, [])

  // A new city: turn to face it (or jump there, under reduced motion or
  // before the globe has loaded).
  useEffect(() => {
    const target = { phi: phiFacing(active.lon), theta: thetaFacing(active.lat) }
    // Short way round: bring the target within half a turn of where we are.
    const from = view.current
    while (target.phi - from.phi > Math.PI) target.phi -= 2 * Math.PI
    while (target.phi - from.phi < -Math.PI) target.phi += 2 * Math.PI
    if (prefersReducedMotion() || !globeRef.current) {
      view.current = target
      turn.current = null
      globeRef.current?.update({ phi: target.phi, theta: target.theta })
      return
    }
    turn.current = { from: { ...from }, to: target, start: performance.now() }
  }, [active.lat, active.lon])

  // Markers or theme changed: repaint the markers and colours.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const id = requestAnimationFrame(() => {
      const palette = readGlobePalette(stage)
      globeRef.current?.update({
        ...globeLook(stage),
        baseColor: palette.dots,
        glowColor: palette.glow,
        markers: toCobeMarkers(markers, active, palette),
      })
    })
    return () => cancelAnimationFrame(id)
  }, [markers, active, resolvedTheme])

  return (
    <div ref={stageRef} className="sidebar-globe relative mx-auto aspect-square w-full max-w-[200px]" aria-hidden="true">
      <canvas ref={canvasRef} className="size-full" />
      <span
        className="sidebar-globe-pulse"
        style={{ positionAnchor: "--cobe-active", "--globe-visible": "var(--cobe-visible-active, 0)" } as CSSProperties}
      />
    </div>
  )
}

// Light or dark globe, from the theme (review fix 2): the CSS variable
// --sidebar-globe-dark is 1 in dark mode (navy ball, light dots) and 0 in
// light mode (pale ball, dark dots).
function globeLook(stage: HTMLElement) {
  const dark = getComputedStyle(stage).getPropertyValue("--sidebar-globe-dark").trim() === "1"
  return dark ? { dark: 1, mapBrightness: 6 } : { dark: 0, mapBrightness: 1.4 }
}

// Saved cities as markers (warm or cool), the active city bigger (added
// even when it is a searched city that is not saved), and an invisible
// marker with the id "active" for the pulse ring's anchor.
function toCobeMarkers(markers: SidebarGlobeMarker[], active: Active, palette: GlobePalette) {
  const isActive = (m: { lat: number; lon: number }) => Math.abs(m.lat - active.lat) < 0.01 && Math.abs(m.lon - active.lon) < 0.01
  const colour = (tempC: number | null) => (tempC !== null && tempC >= WARM_FROM_C ? palette.warm : palette.cool)
  const saved = markers.filter((marker) => !isActive(marker))
  return [
    ...saved.map((marker) => ({ location: [marker.lat, marker.lon] as [number, number], size: 0.04, color: colour(marker.tempC) })),
    { location: [active.lat, active.lon] as [number, number], size: 0.07, color: colour(active.tempC) },
    { location: [active.lat, active.lon] as [number, number], size: 0, id: "active" },
  ]
}
