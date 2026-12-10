// The "painting" that fills the hero panel (build spec Part D): a live,
// generated landscape instead of an image file. Sky, a soft light,
// three layers of hills (a nod to Vitosha), clouds, and stars at night.
//
// What makes it look painted rather than like a CSS gradient: an SVG
// filter. feTurbulence generates a cloudy noise pattern; feDisplacementMap
// uses that noise to push each pixel of the hills and clouds a little
// sideways or up/down. Straight edges become wobbly, brush-like edges. A
// faint grain on top adds canvas texture.
//
// Colours: one palette per weather family (clear, cloudy, rain, storm,
// snow, fog), chosen from Sofia's REAL current condition. Light mode shows the
// day palette, dark mode the night palette; both are drawn, stacked, and
// the theme crossfades between them (600ms, `crossfade` token). The
// palette values live in globals.css section 10.
//
// Motion: only the cloud layer moves, drifting slowly sideways and back
// (`drift` token, 50s). It is its own layer, so the browser slides the
// finished picture instead of repainting the filter every frame. Static
// under reduced motion.
//
// A server component: no JavaScript is sent for it at all.

import { useId } from "react"
import type { PaintFamily } from "@/lib/sky"

// `time` (dashboard, spec J5): paint the CITY's day or night whatever the
// theme. Left out (landing hero): light mode shows day, dark mode night.
export function PaintedSky({ paint, time }: { paint: PaintFamily; time?: "day" | "night" }) {
  return (
    <div data-paint={paint} aria-hidden="true" className="absolute inset-0">
      {time ? (
        <Scene time={time} className={`paint-${time}`} />
      ) : (
        <>
          <Scene time="day" className="paint-day opacity-100 dark:opacity-0" />
          <Scene time="night" className="paint-night opacity-0 dark:opacity-100" />
        </>
      )}
      <Grain />
    </div>
  )
}

function Scene({ time, className }: { time: "day" | "night"; className: string }) {
  // Unique ids for this scene's gradients and filters, so the day and
  // night copies (and any later reuse) never point at each other's.
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  const sky = `${id}-sky`
  const glow = `${id}-glow`
  const brush = `${id}-brush`
  const soft = `${id}-soft`

  return (
    <div className={`paint-crossfade absolute inset-0 ${className}`}>
      {/* The still part: sky, light, stars, hills. */}
      <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--p-top)" }} />
            <stop offset="1" style={{ stopColor: "var(--p-bottom)" }} />
          </linearGradient>
          <radialGradient id={glow} cx="0.74" cy="0.24" r="0.42">
            <stop offset="0" style={{ stopColor: "var(--p-glow)", stopOpacity: 0.9 }} />
            <stop offset="1" style={{ stopColor: "var(--p-glow)", stopOpacity: 0 }} />
          </radialGradient>
          <filter id={brush} x="-5%" y="-10%" width="110%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="42" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>

        <rect width="1280" height="720" fill={`url(#${sky})`} />
        <rect width="1280" height="720" fill={`url(#${glow})`} />

        {time === "night" && (
          <g style={{ opacity: "var(--p-stars)" }}>
            {STARS.map((star) => (
              <circle key={`${star.x}-${star.y}`} cx={star.x} cy={star.y} r={star.r} style={{ fill: "var(--p-glow)", opacity: star.o }} />
            ))}
          </g>
        )}

        <g filter={`url(#${brush})`}>
          <path d={HILL_FAR} style={{ fill: "var(--p-far)" }} />
          <path d={HILL_MID} style={{ fill: "var(--p-mid)" }} />
          <path d={HILL_NEAR} style={{ fill: "var(--p-near)" }} />
        </g>
      </svg>

      {/* The moving part: clouds, in their own layer, a bit wider than the
          panel so the drift never shows an edge. */}
      <svg
        viewBox="0 0 1600 720"
        preserveAspectRatio="xMidYMid slice"
        className="painted-clouds absolute inset-y-0 left-0 h-full w-[125%]"
      >
        <defs>
          <filter id={soft} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blurred" />
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" seed="3" result="noise" />
            <feDisplacementMap in="blurred" in2="noise" scale="60" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter={`url(#${soft})`} style={{ fill: "var(--p-cloud)", opacity: "var(--p-cloud-opacity)" }}>
          {CLOUDS.map(([cx, cy, rx, ry]) => (
            <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
          ))}
        </g>
      </svg>
    </div>
  )
}

// A fine canvas-like grain over everything, the same in both themes.
function Grain() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  return (
    <svg className="absolute inset-0 size-full opacity-[0.07] mix-blend-overlay" preserveAspectRatio="none">
      <filter id={`${id}-grain`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id}-grain)`} />
    </svg>
  )
}

// --- Shapes (in a 1280 x 720 picture) ----------------------------------------

// Three ridges, far to near. The far one rises in a broad dome left of
// centre, like Vitosha seen from Sofia. Each shape runs 80px past the
// left, right and bottom edges: the brush filter wobbles edges, and an
// edge inside the picture would show a gap along the border.
const HILL_FAR =
  "M-80 470 L0 455 C140 420 260 380 380 392 C470 400 520 350 610 330 C700 312 760 360 840 372 C960 390 1040 352 1140 360 C1210 366 1250 390 1280 398 L1360 410 V820 H-80 Z"
const HILL_MID =
  "M-80 556 L0 540 C160 500 300 470 450 486 C600 502 700 460 860 470 C1000 478 1120 510 1280 492 L1360 488 V820 H-80 Z"
const HILL_NEAR =
  "M-80 640 L0 630 C200 590 380 600 560 612 C760 626 900 580 1080 590 C1180 596 1240 610 1280 606 L1360 604 V820 H-80 Z"

// Cloud banks: [centre x, centre y, width radius, height radius], in a
// 1600-wide picture (the cloud layer is wider than the panel).
const CLOUDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [300, 170, 180, 46], [390, 150, 120, 40], [220, 185, 110, 34],
  [820, 110, 220, 50], [930, 95, 130, 38], [720, 125, 120, 36],
  [1300, 200, 200, 44], [1400, 185, 120, 36], [1210, 210, 110, 30],
  [600, 300, 160, 30], [690, 292, 100, 26],
]

// Stars for the night sky: positions from a fixed formula (not random),
// so the server and every visit draw exactly the same sky.
const STARS = Array.from({ length: 42 }, (_, i) => {
  const x = (i * 293 + 71) % 1280
  const y = (i * 157 + 23) % 330
  return { x, y, r: 0.8 + ((i * 7) % 10) / 10, o: 0.35 + ((i * 13) % 10) / 16 }
})
