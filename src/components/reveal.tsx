"use client"

// Fades its content in and slides it into place the first time it
// scrolls into view (the `reveal` motion token, spec A5).
//
// The split of work:
// - This component only WATCHES: an IntersectionObserver (a browser
//   feature that reports when an element enters the screen) marks the
//   element data-revealed="true", once, then stops watching.
// - The CSS in globals.css (section 9) does the MOVING: hidden and offset
//   until marked, then a transition to visible and in place. Opacity and
//   translate only.
// - No JavaScript, or reduced motion: the CSS never hides it in the first
//   place, so the content is simply there.
//
// x / y: where it slides in from (default 24px below). delayMs: wait
// before starting, for one-after-another entrances.

import type { CSSProperties, ReactNode } from "react"

type RevealProps = {
  children: ReactNode
  className?: string
  delayMs?: number
  x?: string
  y?: string
}

export function Reveal({ children, className = "", delayMs = 0, x = "0px", y = "24px" }: RevealProps) {
  return (
    <div
      className={`reveal ${className}`}
      style={
        {
          "--reveal-delay": `${delayMs}ms`,
          "--reveal-x": x,
          "--reveal-y": y,
        } as CSSProperties
      }
      ref={(element) => {
        if (!element) return
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (entry?.isIntersecting) {
              // Set straight on the element: no React re-render needed.
              element.dataset.revealed = "true"
              observer.disconnect()
            }
          },
          { threshold: 0.15 },
        )
        observer.observe(element)
        return () => observer.disconnect()
      }}
    >
      {children}
    </div>
  )
}
