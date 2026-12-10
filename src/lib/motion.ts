// Motion tokens: the ONLY place animation timings and curves are defined.
//
// Every animation in the app uses one of these. Nothing uses a library's
// default duration or easing, because defaults are a sign nobody chose.
//
// The values come from the build spec (DAY-5-BUILD-SPEC.md, A5), measured
// on the reference sites:
// - ui, ui-slow, grow, nudge, draw: Vantage and Stripe's real curves
// - reveal: the scroll-in for sections (fade up 24px)
//
// How the numbers reach each kind of animation:
// - CSS transitions: layout.tsx writes them onto <html> as CSS variables
//   (see motionCssVariables below). globals.css turns those into classes
//   like `motion-ui-slow`. So a CSS hover and a JS animation read the
//   same numbers from this file.
// - JS animation libraries (Motion, GSAP, added in later stages) import
//   the values from here directly.
//
// Reduced motion: when the visitor's system asks for less motion,
// globals.css switches every CSS animation/transition off, and the JS
// animations check prefersReducedMotion() before running.

// A cubic-bezier curve as four numbers: the format Motion takes directly.
type Bezier = readonly [number, number, number, number]

type MotionToken = {
  /** milliseconds */
  duration: number
  ease: Bezier
}

export const motion = {
  // Colour, background, border changes on hover. Fast and quiet.
  ui: { duration: 150, ease: [0.4, 0, 0.2, 1] },
  // Buttons and the header's frosted glass. A soft ease-out.
  uiSlow: { duration: 300, ease: [0.25, 1, 0.5, 1] },
  // Bento cards growing 4px on hover (Stripe).
  grow: { duration: 800, ease: [0.165, 0.84, 0.44, 1] },
  // Small icon moves, like the expand arrows on a card. Strong ease-out.
  nudge: { duration: 600, ease: [0.16, 1, 0.3, 1] },
  // Sections arriving on scroll: opacity 0 -> 1, moving up 24px -> 0.
  reveal: { duration: 700, ease: [0.16, 1, 0.3, 1] },
  // SVG lines drawing themselves: the 24h chart, then the diagram.
  drawChart: { duration: 1200, ease: [0.25, 1, 0.5, 1] },
  drawDiagram: { duration: 2500, ease: [0.25, 1, 0.5, 1] },
  // A sky-wall card lifting out of the stack on hover (Webflow, spec G2):
  // 400ms on the ui-slow curve.
  wallHover: { duration: 400, ease: [0.25, 1, 0.5, 1] },
  // The orbit card's table rows and bubbles arriving when the city
  // switches (Notion, spec G1): a short fade and 8px slide.
  swap: { duration: 300, ease: [0.25, 1, 0.5, 1] },
  // The globe's labels and callouts arriving (Cloudflare's measured
  // overlay entrance, spec H1): opacity + 12px, 900ms.
  overlay: { duration: 900, ease: [0.22, 1, 0.36, 1] },
  // Day sky <-> night sky in the hero panel when the theme changes
  // (build spec Part D). A plain smooth in-and-out.
  crossfade: { duration: 600, ease: [0.4, 0, 0.2, 1] },
  // The painted clouds drifting one way and back (spec Part D: 40-60s).
  // A gentle in-and-out curve, so the turn at each end is invisible.
  drift: { duration: 50_000, ease: [0.45, 0, 0.55, 1] },
  // The dashboard's wind needle springing to the real direction (spec J8,
  // J10). The curve's second value is above 1, so the needle swings a
  // little past its target and settles back, like a real compass.
  spring: { duration: 900, ease: [0.34, 1.56, 0.64, 1] },
  // Login/signup field focus ring and halo (spec I3): the CSS "ease" curve.
  field: { duration: 240, ease: [0.25, 0.1, 0.25, 1] },
  // Login/signup button colour and shadow (spec I4), measured from the
  // reference: very quick start, long soft finish.
  press: { duration: 150, ease: [0, 0.09, 0.4, 1] },
  // Landing bento (spec K, measured on Stripe): the "+" icon turning on
  // hover, and the detail panel rising when a card opens.
  entry: { duration: 800, ease: [0.165, 0.84, 0.44, 1] },
  panelIn: { duration: 800, ease: [0.22, 1, 0.36, 1] },
  // The panel's backdrop fading in, and everything leaving on close:
  // the plain CSS "ease" curve.
  overlayIn: { duration: 250, ease: [0.25, 0.1, 0.25, 1] },
  overlayOut: { duration: 300, ease: [0.25, 0.1, 0.25, 1] },
} as const satisfies Record<string, MotionToken>

// The gap between items that arrive one after another (lists, stats).
export const revealStaggerMs = 80
// How far a revealing element travels upwards, in px.
export const revealDistancePx = 24

// Endless loops. Linear on purpose: a loop that eases would visibly
// speed up and slow down at every repeat.
export const loops = {
  // The city strip scrolling sideways.
  marqueeMs: 60_000,
  // The sky ribbon and clouds drifting. Each layer picks a value in this
  // range so the layers never line up into a visible repeat.
  skyMinMs: 20_000,
  skyMaxMs: 40_000,
  // The orbiting icons (spec G1, Notion's measured value): one lap in 64 s.
  orbitLapMs: 64_000,
  // The orbit card switches city every 8 s (Notion uses 5.3 s; slowed
  // down in review so there is time to read the answer).
  orbitScenarioMs: 8_000,
  // The globe (spec H1, changed in review): one full sway, Sofia -> 60°
  // one way -> back -> 60° the other way -> back, takes 40 s.
  globeSwayMs: 40_000,
} as const

// Lenis smooth scrolling on the landing page. Each frame the page moves
// this fraction of the way to where the wheel wants it: 0.1 = soft but
// still responsive. Section links scroll with the same value. (The 52px
// stop above each section comes from `scroll-padding-top` in globals.css,
// which Lenis respects: one place for that number.)
export const smoothScroll = { lerp: 0.1 } as const

export type MotionName = keyof typeof motion

// Rolling digits (NumberFlow): the clock and the counting temperatures.
// NumberFlow would otherwise use its own default timing.
export const numberFlowTiming = {
  transformTiming: { duration: motion.nudge.duration, easing: `cubic-bezier(${motion.nudge.ease.join(", ")})` },
  spinTiming: { duration: motion.nudge.duration, easing: `cubic-bezier(${motion.nudge.ease.join(", ")})` },
  opacityTiming: { duration: motion.ui.duration, easing: `cubic-bezier(${motion.ui.ease.join(", ")})` },
} as const

// "cubic-bezier(0.4, 0, 0.2, 1)": the same curve in the format CSS reads.
export function cssEase(name: MotionName): string {
  return `cubic-bezier(${motion[name].ease.join(", ")})`
}

// Motion (the library) measures time in seconds, not milliseconds.
export function seconds(ms: number): number {
  return ms / 1000
}

// The CSS variables layout.tsx puts on <html>. globals.css reads them.
// Names: --motion-<token>-duration and --motion-<token>-ease.
// The loops too: --motion-marquee-duration, --motion-sky-min-duration,
// --motion-sky-max-duration, --motion-orbit-duration (CSS keyframe
// animations use these).
export const motionCssVariables: Record<string, string> = {
  ...Object.fromEntries(
    (Object.keys(motion) as MotionName[]).flatMap((name) => [
      [`--motion-${kebab(name)}-duration`, `${motion[name].duration}ms`],
      [`--motion-${kebab(name)}-ease`, cssEase(name)],
    ]),
  ),
  "--motion-marquee-duration": `${loops.marqueeMs}ms`,
  "--motion-sky-min-duration": `${loops.skyMinMs}ms`,
  "--motion-sky-max-duration": `${loops.skyMaxMs}ms`,
  "--motion-orbit-duration": `${loops.orbitLapMs}ms`,
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

// For inline styles: motionVar("grow", "ease") -> "var(--motion-grow-ease)".
export function motionVar(name: MotionName, part: "duration" | "ease"): string {
  return `var(--motion-${kebab(name)}-${part})`
}

// True when the visitor's system asks for reduced motion. Browser only:
// on the server there is no visitor setting to read, so it says false and
// the browser decides once the page is running.
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
