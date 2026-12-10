"use client"

// Shows a piece of UI designed at a fixed width, shrunk to fit its box,
// like a picture (the landing's bento previews and panel tiles, spec K).
//
// The dashboard cards are built in fixed pixels, so they cannot simply be
// squeezed: this draws them at their real `width`, then scales the whole
// thing down with a transform (never up) so it fits both the box's width
// and, if `fitHeight` is set, its height. A ResizeObserver re-measures
// when the box changes size; nothing runs otherwise.

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

export function FitScale({ width, fitHeight = false, children }: { width: number; fitHeight?: boolean; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return
    const measure = () => {
      const byWidth = box.clientWidth / width
      const byHeight = fitHeight ? box.clientHeight / inner.offsetHeight : Infinity
      const scale = Math.min(1, byWidth, byHeight)
      setFit({ scale, height: inner.offsetHeight * scale })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [width, fitHeight])

  return (
    <div ref={boxRef} className={`flex w-full justify-center ${fitHeight ? "h-full items-center" : ""}`}>
      {/* The outer box takes the SCALED size, so the layout around it is right. */}
      <div style={{ width: width * (fit?.scale ?? 1), height: fit?.height, visibility: fit ? "visible" : "hidden" }}>
        <div ref={innerRef} style={{ width, transform: `scale(${fit?.scale ?? 1})`, transformOrigin: "top left" }}>
          {children}
        </div>
      </div>
    </div>
  )
}
