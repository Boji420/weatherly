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
//
// Each card is the dashboard's real current-weather card (Part J), drawn
// at 320 x 400 and scaled down to fit its slanted frame (FitScale).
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
import type { CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import { FitScale } from "@/components/fit-scale"
import { CurrentCard } from "@/components/dashboard/current-card"

export type SkyWallCard = {
  city: CitySearchResult
  weather: CurrentWeather
  forecast: ForecastResponse | null // null if that city's forecast failed
}

// The size each card is drawn at before it is scaled into its frame.
const CARD_W = 320
const CARD_H = 400
const noop = () => {}

// Webflow's measured ratio: the strip moves 0.38px per scrolled px.
const SLIDE_PER_SCROLL_PX = 0.38

export function SkyWallStrip({ cards }: { cards: SkyWallCard[] }) {
  const stripRef = useRef<HTMLUListElement>(null)
  const [lifted, setLifted] = useState<number | null>(null)
  // The card whose number is set to 0 for one frame, so it rolls back up
  // to the real temperature (the card's digits roll on every change).
  const [zeroed, setZeroed] = useState<number | null>(null)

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
    setZeroed(index)
    // Two frames later (once 0 has been drawn), back to the real number.
    requestAnimationFrame(() => requestAnimationFrame(() => setZeroed(null)))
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
          const offset = lifted === null ? 0 : index - lifted
          const style = {
            "--i": index,
            "--hover-x": offset === 0 ? "26px" : "0px",
            "--hover-y": offset === 0 ? "-10px" : Math.abs(offset) === 1 ? "-7px" : "0px",
            zIndex: offset === 0 ? 20 : undefined,
          } as CSSProperties

          return (
            <li key={card.city.name} className="sky-wall-card shrink-0 max-sm:snap-start" style={style}>
              <FitScale width={CARD_W} fitHeight>
                <div className="dash-v2 dash-static flex flex-col [&>section]:flex-1" style={{ height: CARD_H }}>
                  <CurrentCard
                    city={card.city}
                    state={{ status: "loaded", data: card.weather }}
                    forecast={card.forecast ? { status: "loaded", data: card.forecast } : { status: "loading" }}
                    heldTempC={zeroed === index ? 0 : card.weather.tempC}
                    onRetry={noop}
                    saveButton={null}
                    headingLevel="h3"
                  />
                </div>
              </FitScale>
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
