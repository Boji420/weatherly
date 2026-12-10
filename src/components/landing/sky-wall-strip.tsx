"use client"

// The slanted strip of 12 city cards (build spec G2). Three things move:
//
// 1. The slant itself is plain CSS (globals.css, "Sky wall"): every card
//    is skewed 29.5° and overlaps its neighbour, each a little further
//    back, so a flat row reads as a 3D gallery. Nothing animates there.
//
// 2. Scrolling slides the strip (desktop, ≥640px): GSAP's ScrollTrigger
//    ties the strip's sideways position to the page's scroll position
//    ("scrub"), 0.38px to the left for every pixel scrolled (Webflow's
//    measured ratio). Nothing moves on a timer: stop scrolling and the
//    wall stops. It runs on the same clock as Lenis (smooth-scroll.tsx).
//    At the section's midpoint the strip is centred. Cards coming in from
//    the right edge are faint and become solid as they move in.
//
// 3. Hover (mouse only): the card under the pointer lifts out of the
//    stack (+26px right, -10px up, on top of its neighbours), the two
//    neighbours rise 7px, and its temperature rolls again from 0.
//    The cards are inert (see below), so they get no mouse events of
//    their own: the strip's wrapper watches the pointer and works out
//    which slanted card is under it (cardUnder, at the bottom).
//
// Phones (<640px): no scroll tie-in; the strip is a row you swipe
// sideways, snapping card by card. Reduced motion: the strip stays still
// in the centre; hover still lifts, but instantly.
//
// Decorative (build spec Part F, item 9, like the hero window and the
// bento previews): the strip is aria-hidden and inert, so screen readers
// skip it and Tab never stops on a card. One visually hidden sentence in
// sky-wall.tsx says what the section shows.

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { degrees } from "@/lib/format"
import { skyFor, skyGradient, skyShade } from "@/lib/sky"
import { RollingTemperature } from "@/components/weather-ios/rolling-temperature"
import { CityClock } from "./city-clock"

export type SkyWallCard = {
  name: string
  tempC: number
  description: string
  icon: string
  timezoneOffset: number
  // Today's high and low; null if that city's forecast is missing.
  range: { highC: number; lowC: number } | null
}

// Webflow's measured ratio: the strip moves 0.38px per scrolled px.
const SLIDE_PER_SCROLL_PX = 0.38

export function SkyWallStrip({ cards }: { cards: SkyWallCard[] }) {
  const stripRef = useRef<HTMLUListElement>(null)
  const [lifted, setLifted] = useState<number | null>(null)
  // How many times each card has been hovered. Used as the number's React
  // key: a new key remounts it, which makes it roll up from 0 again.
  const [rolls, setRolls] = useState<number[]>([])

  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    gsap.registerPlugin(ScrollTrigger)
    const media = gsap.matchMedia()

    media.add("(min-width: 640px) and (prefers-reduced-motion: no-preference)", () => {
      const section = strip.closest("section")
      if (!section) return
      const items = Array.from(strip.children) as HTMLElement[]

      // How far the strip travels while the section crosses the screen:
      // from the section's top entering at the bottom of the screen to
      // its bottom leaving at the top.
      const travel = () => (section.offsetHeight + window.innerHeight) * SLIDE_PER_SCROLL_PX

      // Cards near the right edge are faint, solid once 30% of the screen in.
      const fadeCards = () => {
        const width = window.innerWidth
        for (const item of items) {
          const left = item.getBoundingClientRect().left
          item.style.opacity = String(gsap.utils.clamp(0, 1, (width - left) / (width * 0.3)))
        }
      }

      gsap.fromTo(
        strip,
        { x: () => travel() / 2 },
        {
          x: () => -travel() / 2,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: fadeCards,
            onRefresh: fadeCards,
          },
        },
      )

      return () => {
        for (const item of items) item.style.opacity = ""
      }
    })

    return () => media.revert()
  }, [])

  function lift(index: number) {
    setLifted(index)
    setRolls((counts) => {
      const next = [...counts]
      next[index] = (next[index] ?? 0) + 1
      return next
    })
  }

  return (
    <div
      className="mt-12 max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:scroll-px-4 sm:mt-16"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || !stripRef.current) return
        const index = cardUnder(stripRef.current, event.clientX, event.clientY, lifted)
        if (index === null) setLifted(null)
        else if (index !== lifted) lift(index)
      }}
      onPointerLeave={() => setLifted(null)}
    >
      <ul
        ref={stripRef}
        aria-hidden="true"
        inert
        className="sky-wall flex w-max py-16 max-sm:px-4 sm:relative sm:left-1/2 sm:-translate-x-1/2 sm:py-24"
      >
        {cards.map((card, index) => {
          const sky = skyFor(card.icon)
          const offset = lifted === null ? 0 : index - lifted
          const style = {
            "--i": index,
            "--hover-x": offset === 0 ? "26px" : "0px",
            "--hover-y": offset === 0 ? "-10px" : Math.abs(offset) === 1 ? "-7px" : "0px",
            zIndex: offset === 0 ? 20 : undefined,
          } as CSSProperties

          return (
            <li key={card.name} className="sky-wall-card shrink-0 max-sm:snap-start" style={style}>
              <div
                className="relative isolate flex size-full flex-col overflow-hidden rounded-md p-4 text-on-sky sm:p-5"
                style={{ backgroundImage: skyGradient(sky) }}
              >
                {/* The dashboard's readability shade: deeper on pale skies. */}
                <span
                  aria-hidden="true"
                  className="dash-sky-shade absolute inset-0 -z-10"
                  style={{ "--shade-k": skyShade(sky) } as CSSProperties}
                />
                <span className="text-[15px] leading-tight font-medium sm:text-[20px]">{card.name}</span>
                <span className="mt-1 font-mono text-[12px] text-on-sky-muted sm:text-[13px]">
                  <CityClock timezoneOffset={card.timezoneOffset} />
                </span>
                <RollingTemperature
                  key={rolls[index] ?? 0}
                  valueC={card.tempC}
                  countUpOnView
                  className="mt-3 block text-[44px] leading-none font-extralight tracking-[-0.04em] sm:mt-4 sm:text-[64px]"
                />
                <span className="mt-2 max-w-[110px] text-[12px] leading-snug font-medium first-letter:uppercase sm:max-w-[160px] sm:text-[15px]">
                  {card.description}
                </span>
                {card.range && (
                  <span className="mt-1 max-w-[110px] text-[12px] leading-snug sm:max-w-[160px] sm:text-[15px]">
                    Макс. {degrees(card.range.highC)}&nbsp; Мин. {degrees(card.range.lowC)}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// tan(29.5°): how far down a card's top edge slopes per pixel across.
const SLANT = Math.tan((29.5 * Math.PI) / 180)

// Which card is under the pointer, or null. A skewed card is a slanted
// box: x between its left and right edge, and y between its top edge
// (which slopes down to the right) and that edge plus the card's height.
// Later cards are drawn on top, so they are checked first, and a lifted
// card (drawn above everything) before all of them.
function cardUnder(strip: HTMLElement, x: number, y: number, lifted: number | null): number | null {
  const items = Array.from(strip.children) as HTMLElement[]
  const order = items.map((_, index) => index).reverse()
  if (lifted !== null) order.unshift(lifted)
  for (const index of order) {
    const item = items[index]
    if (!item) continue
    const box = item.getBoundingClientRect()
    if (x < box.left || x > box.right) continue
    const height = box.height - box.width * SLANT
    const top = box.top + (x - box.left) * SLANT
    if (y >= top && y <= top + height) return index
  }
  return null
}
