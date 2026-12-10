// The twinkling night sky behind the globe (build spec H1). It was the
// night stats' sky (B7) until the globe section replaced that band.

import type { CSSProperties } from "react"
import { seededRandom } from "@/lib/seeded-random"

// ≤60 small stars (spec: 56 here), each twinkling on its own 3–6s loop,
// plus one shooting star every ~10s. Positions come from a fixed seed,
// so the server and the browser draw exactly the same sky.
export function StarField() {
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
