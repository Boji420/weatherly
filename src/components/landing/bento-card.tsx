"use client"

// One card of the "Функции" bento grid (build spec B5).
//
// Everything visual is CSS (globals.css section 13): the sky, the grow on
// hover, the title and icon gliding with the corners. This component's
// only JavaScript is the light that follows the mouse: on every mouse
// move it writes the pointer's position into two CSS variables
// (--glow-x, --glow-y). The CSS moves the light there with a transform.
// Writing the variables straight onto the element means React never
// re-renders while the mouse moves.
//
// The whole card is a link into the app (sign-up, or the dashboard when
// logged in): the grow-on-hover and the expand icon both say "open this".
// Its name for screen readers is the card's title; the preview inside is
// decoration (aria-hidden, inert).

import Link from "next/link"
import type { CSSProperties, PointerEvent, ReactNode } from "react"

type BentoCardProps = {
  title: string
  href: string
  // A CSS gradient variable from globals.css, e.g. "var(--bento-dawn)".
  sky: string
  className?: string
  id?: string
  // The map fills the whole card; every other preview sits in the lower
  // two thirds, under the title.
  fullBleed?: boolean
  children: ReactNode
}

export function BentoCard({ title, href, sky, className = "", id, fullBleed = false, children }: BentoCardProps) {
  function moveGlow(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    card.style.setProperty("--glow-x", `${event.clientX - box.left}px`)
    card.style.setProperty("--glow-y", `${event.clientY - box.top}px`)
  }

  return (
    <Link
      href={href}
      id={id}
      onPointerMove={moveGlow}
      className={`bento group relative block rounded-lg ${className}`}
    >
      <div className="bento-frame">
        <div className="bento-glow" />
      </div>
      <div className="bento-inner" style={{ backgroundImage: sky } as CSSProperties}>
        {/* Dark mode: the same sky, deeper, like the hero window. */}
        <div className="pointer-events-none absolute inset-0 dark:bg-background/25" />
        <div className="bento-glow" />

        <div
          aria-hidden="true"
          inert
          className={
            fullBleed
              ? "absolute inset-0"
              : "absolute inset-x-0 top-[30%] bottom-0 flex items-center justify-center px-5 pb-6 sm:px-8 sm:pb-8"
          }
        >
          {children}
        </div>

        <div className="bento-title absolute top-6 left-6 sm:top-7 sm:left-7">
          <h3 className="type-h3 font-medium! text-on-sky">{title}</h3>
        </div>
        <ExpandIcon />
      </div>
    </Link>
  )
}

// Two small arrows pointing out of the corner. On hover they move 2px
// further out (nudge token).
function ExpandIcon() {
  return (
    <span className="bento-expand absolute top-5 right-5 flex size-9 items-center justify-center rounded-pill bg-on-sky/15 text-on-sky sm:top-6 sm:right-6">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <g className="bento-arrow bento-arrow-out">
          <path d="M14 4h6v6" />
          <path d="M20 4l-6.5 6.5" />
        </g>
        <g className="bento-arrow bento-arrow-in">
          <path d="M10 20H4v-6" />
          <path d="M4 20l6.5-6.5" />
        </g>
      </svg>
    </span>
  )
}
