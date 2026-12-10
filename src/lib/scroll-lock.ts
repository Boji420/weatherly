// Stops the page behind a modal panel from scrolling (spec K2).
//
// The landing page scrolls through Lenis (smooth-scroll.tsx), which moves
// the page itself, so hiding the overflow alone is not enough: Lenis has
// to be told to stop too. smooth-scroll.tsx registers its Lenis here; on
// pages without Lenis (or with reduced motion) only the overflow is set.

type Stoppable = { stop: () => void; start: () => void }

let lenis: Stoppable | null = null

export function registerLenis(instance: Stoppable | null) {
  lenis = instance
}

export function lockPageScroll(): () => void {
  const root = document.documentElement
  const before = root.style.overflow
  root.style.overflow = "hidden"
  lenis?.stop()
  return () => {
    root.style.overflow = before
    lenis?.start()
  }
}
