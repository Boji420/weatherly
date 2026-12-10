// "Цялата прогноза. Нищо излишно." (build spec B7): four true numbers
// under a slowly twinkling night sky.
//
// Every number is a plain fact about the free forecast we use:
// - 24: the next 24 hours, hour by hour (in 3-hour steps);
// - 5: days ahead;
// - 40: the forecast returns 40 readings (one every 3 hours for 5 days);
// - 0 €: it costs nothing and asks for no card.
//
// They fade up one after another (120ms apart) and roll up from 0.

import type { CSSProperties } from "react"
import { Reveal } from "@/components/reveal"
import { RollingNumber } from "@/components/rolling-number"

const STATS = [
  { value: 24, suffix: undefined, label: "часа почасова прогноза" },
  { value: 5, suffix: undefined, label: "дни напред" },
  { value: 40, suffix: undefined, label: "измервания за 5 дни" },
  // A no-break space keeps "0" and "€" together.
  { value: 0, suffix: "\u00a0€", label: "без карта" },
]

const STAT_STAGGER_MS = 120

export function NightStats() {
  return (
    <section className="relative isolate overflow-hidden bg-night text-on-sky dark:bg-surface">
      <StarField />
      {/* No top padding: this band continues the "Как работи" band above,
          which already has its full bottom padding. */}
      <div className="page-container section-y flex flex-col items-center pt-0! text-center">
        <Reveal>
          <h2 className="type-display font-medium! text-balance">Цялата прогноза. Нищо излишно.</h2>
        </Reveal>

        <div className="mt-14 w-full max-w-[1100px] sm:mt-20 [--hairline-color:color-mix(in_srgb,var(--on-sky)_50%,transparent)]">
          <div className="hairline" />
          <dl className="grid grid-cols-2 gap-y-10 py-10 sm:py-14 lg:grid-cols-4">
            {STATS.map((stat, index) => (
              // The Reveal box is the dt/dd group. The number shows first,
              // but the label is the <dt>, so a screen reader hears
              // "дни напред: 5".
              <Reveal
                key={stat.label}
                delayMs={index * STAT_STAGGER_MS}
                className="flex flex-col items-center gap-2 px-2"
              >
                <dd className="text-[48px] leading-none font-light tracking-[-0.03em] tabular-nums">
                  <RollingNumber value={stat.value} suffix={stat.suffix} countUpOnView />
                </dd>
                <dt className="order-last text-[16px] text-balance text-on-sky/60">{stat.label}</dt>
              </Reveal>
            ))}
          </dl>
          <div className="hairline" />
        </div>
      </div>
    </section>
  )
}

// ≤60 small stars (spec: 56 here), each twinkling on its own 3–6s loop,
// plus one shooting star every ~10s. Positions come from a fixed seed,
// so the server and the browser draw exactly the same sky.
function StarField() {
  const random = seededRandom(7)
  const stars = Array.from({ length: 56 }, () => ({
    left: random() * 100,
    top: random() * 100,
    size: random() < 0.8 ? 1 : 2,
    duration: 3 + random() * 3,
    delay: random() * -6, // negative: already mid-twinkle on arrival
  }))

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {stars.map((star, index) => (
        <span
          key={index}
          className="star absolute rounded-pill bg-on-sky"
          style={
            {
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              "--twinkle-duration": `${star.duration}s`,
              "--twinkle-delay": `${star.delay}s`,
            } as CSSProperties
          }
        />
      ))}
      <span className="shooting-star absolute top-[14%] left-[62%]" />
    </div>
  )
}

// A tiny repeatable random-number generator (mulberry32): the same seed
// always gives the same sequence, unlike Math.random().
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
