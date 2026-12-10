"use client"

// The pause/play button for the city strip (WCAG 2.2.2 "Pause, Stop,
// Hide": anything that moves on its own for more than 5 seconds needs a
// way to stop it).
//
// Why a real <button>: it works with a mouse click, a finger tap, and the
// keyboard (Tab to reach it, Enter or Space to press it) with no extra
// code, and screen readers announce it as a button.
//
// How it stops the strip: this component wraps the strip and puts
// data-paused on it while paused. One CSS rule in globals.css then sets
// animation-play-state: paused on the moving track. The strip itself
// (the city lists) is still drawn on the server and passed in as
// children; only this small wrapper runs in the browser.
//
// aria-pressed tells screen readers the button is a toggle and whether
// it is on. The label switches between "Спри лентата" and "Пусни
// лентата" so it always says what pressing it will do.
//
// With reduced motion the strip never moves, so the button is hidden
// (motion-reduce:hidden): there is nothing to pause.

import { useState, type ReactNode } from "react"

type MarqueeControlsProps = {
  captionId: string
  caption: string
  children: ReactNode
}

export function MarqueeControls({ captionId, caption, children }: MarqueeControlsProps) {
  const [paused, setPaused] = useState(false)
  const label = paused ? "Пусни лентата" : "Спри лентата"

  return (
    <>
      <div className="flex items-center justify-center gap-2">
        <p id={captionId} className="type-small text-muted">
          {caption}
        </p>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={label}
          title={label}
          className="inline-flex size-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:text-foreground motion-reduce:hidden"
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      </div>
      <div className="marquee mx-auto mt-6 max-w-[1200px]" data-paused={paused || undefined}>
        {children}
      </div>
    </>
  )
}

// Also used by the orbit section's pause button (orbit-stage.tsx).
export function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
    </svg>
  )
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.9v10.2a1 1 0 0 0 1.5.86l8.4-5.1a1 1 0 0 0 0-1.72L6 2.04a1 1 0 0 0-1.5.86Z" />
    </svg>
  )
}
