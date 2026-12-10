"use client"

// The "Как работи" diagram (build spec B6): where a request goes, and
// where the API key lives. This is the picture to point at when the
// interview asks about security.
//
//   [Вашият браузър] ──▶ [Сървърът на Weatherly · API ключ] ──▶ [OpenWeatherMap]
//                                     │                      └─▶ [Open-Meteo]
//                                     └─▶ [Supabase · Row Level Security]
//
// Two drawings of the same diagram: wide (from 1024px) and tall (phones
// and tablets), because a wide diagram shrunk onto a phone would have
// unreadable 5px text. CSS shows one of them.
//
// Animation (GSAP + ScrollTrigger), once, when the section scrolls into
// view:
// 1. boxes fade and slide in, 400ms apart (reveal curve, 500ms each);
// 2. lines draw themselves, also 400ms apart (draw-diagram token, 2.5s):
//    each line is dashed with ONE dash as long as the line, and moving
//    that dash (stroke-dashoffset) from "hidden" to "in place" makes the
//    line appear to grow;
// 3. then a small light dot travels along every line, forever, every
//    2.5s: the same dash trick with a dash so short its round ends make
//    a dot.
// Without JavaScript or with reduced motion: the finished diagram, no dots.
//
// autoRound: false — GSAP normally rounds pixel values to whole numbers.
// Our dash offsets run from 1 to 0 in FRACTIONS of the line, so rounding
// would make every line snap on at the halfway point instead of drawing.

import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { CustomEase } from "gsap/CustomEase"
import { motion } from "@/lib/motion"

type Box = { x: number; y: number; w: number; h: number; title: string; sub?: string; key?: boolean }
type Edge = { d: string; arrow: { x: number; y: number; dir: "right" | "down" } }
type Layout = { width: number; height: number; boxes: Box[]; edges: Edge[] }

// Boxes in the order the request travels; edges likewise.
const WIDE: Layout = {
  width: 1000,
  height: 420,
  boxes: [
    { x: 0, y: 172, w: 190, h: 56, title: "Вашият браузър" },
    { x: 330, y: 152, w: 300, h: 96, title: "Сървърът на Weatherly", sub: "API ключ", key: true },
    { x: 790, y: 172, w: 210, h: 56, title: "OpenWeatherMap" },
    { x: 790, y: 290, w: 210, h: 56, title: "Open-Meteo" },
    { x: 330, y: 330, w: 300, h: 76, title: "Supabase", sub: "Row Level Security" },
  ],
  edges: [
    { d: "M190,200 L330,200", arrow: { x: 330, y: 200, dir: "right" } },
    { d: "M630,200 L790,200", arrow: { x: 790, y: 200, dir: "right" } },
    { d: "M630,228 C710,228 710,318 790,318", arrow: { x: 790, y: 318, dir: "right" } },
    { d: "M480,248 L480,330", arrow: { x: 480, y: 330, dir: "down" } },
  ],
}

const TALL: Layout = {
  width: 340,
  height: 520,
  boxes: [
    { x: 70, y: 0, w: 200, h: 52, title: "Вашият браузър" },
    { x: 20, y: 120, w: 300, h: 90, title: "Сървърът на Weatherly", sub: "API ключ", key: true },
    { x: 0, y: 300, w: 160, h: 52, title: "OpenWeatherMap" },
    { x: 180, y: 300, w: 160, h: 52, title: "Open-Meteo" },
    { x: 20, y: 440, w: 300, h: 76, title: "Supabase", sub: "Row Level Security" },
  ],
  edges: [
    { d: "M170,52 L170,120", arrow: { x: 170, y: 120, dir: "down" } },
    { d: "M100,210 C100,255 80,255 80,300", arrow: { x: 80, y: 300, dir: "down" } },
    { d: "M240,210 C240,255 260,255 260,300", arrow: { x: 260, y: 300, dir: "down" } },
    { d: "M170,210 L170,440", arrow: { x: 170, y: 440, dir: "down" } },
  ],
}

const STAGGER_S = 0.4
const BOX_S = 0.5
const PULSE_S = 2.5

export function SecurityDiagram() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = root.current
    if (!element) return
    gsap.registerPlugin(ScrollTrigger, CustomEase)
    // Our motion tokens, turned into GSAP eases (CustomEase reads the
    // same four cubic-bezier numbers CSS uses).
    const revealEase = CustomEase.create("weatherly-reveal", motion.reveal.ease.join(","))
    const drawEase = CustomEase.create("weatherly-draw", motion.drawDiagram.ease.join(","))

    // matchMedia: the animation exists only when motion is welcome, and
    // GSAP removes everything it set if that setting changes.
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const timelines = Array.from(element.querySelectorAll<SVGSVGElement>("svg[data-diagram]")).map((svg) => {
        const boxes = svg.querySelectorAll("[data-box]")
        const lines = svg.querySelectorAll("[data-line]")
        const arrows = svg.querySelectorAll("[data-arrow]")
        const pulses = svg.querySelectorAll("[data-pulse]")

        gsap.set(boxes, { opacity: 0, y: 12 })
        gsap.set(lines, { strokeDashoffset: 1 })
        gsap.set([...arrows, ...pulses], { opacity: 0 })

        const timeline = gsap.timeline({
          scrollTrigger: { trigger: element, start: "top 70%", once: true },
        })
        boxes.forEach((box, index) => {
          timeline.to(box, { opacity: 1, y: 0, duration: BOX_S, ease: revealEase }, index * STAGGER_S)
        })
        lines.forEach((line, index) => {
          const start = STAGGER_S / 2 + index * STAGGER_S
          timeline.to(
            line,
            { strokeDashoffset: 0, duration: motion.drawDiagram.duration / 1000, ease: drawEase, autoRound: false },
            start,
          )
          timeline.to(arrows[index] ?? [], { opacity: 1, duration: BOX_S }, start + 1)
        })
        // Once everything is drawn: the travelling dots.
        timeline.add(() => {
          pulses.forEach((pulse, index) => {
            gsap.set(pulse, { opacity: 1 })
            gsap.fromTo(
              pulse,
              { strokeDashoffset: 0 },
              { strokeDashoffset: -1, duration: PULSE_S, ease: "none", repeat: -1, delay: index * STAGGER_S, autoRound: false },
            )
          })
        })
        return timeline
      })
      return () => timelines.forEach((timeline) => timeline.kill())
    })

    return () => media.revert()
  }, [])

  return (
    <div ref={root} aria-hidden="true">
      <Drawing layout={WIDE} className="mx-auto hidden w-full max-w-[1000px] lg:block" />
      <Drawing layout={TALL} className="mx-auto w-full max-w-[420px] lg:hidden" />
    </div>
  )
}

function Drawing({ layout, className }: { layout: Layout; className: string }) {
  return (
    <svg data-diagram viewBox={`0 0 ${layout.width} ${layout.height}`} className={`overflow-visible ${className}`}>
      {layout.edges.map((edge) => (
        <g key={edge.d}>
          {/* pathLength="1": the dash maths works in "fractions of the
              line", whatever its real length. */}
          <path
            data-line
            d={edge.d}
            pathLength={1}
            strokeDasharray="1 1"
            fill="none"
            style={{ stroke: "var(--foreground)" }}
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <path
            data-arrow
            d={chevron(edge.arrow)}
            fill="none"
            style={{ stroke: "var(--foreground)" }}
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* The travelling dot: a dash of almost zero length with round
              ends, on a gap as long as the line. Hidden until it moves. */}
          <path
            data-pulse
            d={edge.d}
            pathLength={1}
            strokeDasharray="0.0001 1"
            fill="none"
            opacity="0"
            style={{ stroke: "var(--sky-blue)" }}
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      ))}

      {layout.boxes.map((box) => (
        <g key={box.title} data-box>
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            rx="10"
            style={{ fill: "var(--foreground)", stroke: box.key ? "var(--accent)" : "var(--foreground)" }}
            fillOpacity="0.06"
            strokeOpacity={box.key ? 1 : 0.12}
            strokeWidth={box.key ? 1.5 : 1}
          />
          <text
            x={box.x + box.w / 2}
            y={box.sub ? box.y + box.h / 2 - 6 : box.y + box.h / 2 + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="600"
            style={{ fill: "var(--foreground)" }}
          >
            {box.title}
          </text>
          {box.sub && (
            <g style={{ fill: "var(--foreground)" }} fillOpacity="0.6">
              {box.key && <Lock x={box.x + box.w / 2 - 38} y={box.y + box.h / 2 + 7} />}
              <text x={box.x + box.w / 2 + (box.key ? 8 : 0)} y={box.y + box.h / 2 + 18} textAnchor="middle" fontSize="13">
                {box.sub}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  )
}

// A small padlock, drawn at (x, y) = its top-left corner.
function Lock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="5" width="11" height="8" rx="1.5" />
      <path d="M2.5 5V3.5a3 3 0 0 1 6 0V5" fill="none" style={{ stroke: "var(--foreground)" }} strokeOpacity="0.6" strokeWidth="1.4" />
    </g>
  )
}

// The arrow head at the end of a line, pointing right or down.
function chevron({ x, y, dir }: Edge["arrow"]): string {
  return dir === "right" ? `M${x - 7},${y - 5} L${x - 1},${y} L${x - 7},${y + 5}` : `M${x - 5},${y - 7} L${x},${y - 1} L${x + 5},${y - 7}`
}
