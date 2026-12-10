"use client"

// The proximity spotlight border (spec I5, the effect on Stripe's login).
//
// How it works, in plain words: each wrapped field sits inside a box that
// is 1px bigger on every side. That box's background IS the field's
// border (only 1px of it shows around the field). Inside the box, behind
// the field, sits a soft blue circle (the "glow"). When the pointer moves
// over the form, every glow is slid so its centre sits under the pointer.
// Because the field covers the middle, all you ever see of the glow is the
// 1px ring around each field nearest the pointer: the borders light up
// where the pointer is, neighbours included.
//
// Cost: ONE pointermove listener on the form (useSpotlight), and at most
// one requestAnimationFrame per frame, only while the pointer moves.
// Nothing runs when it is still. Off on touch screens and with reduced
// motion (the hook never attaches; the CSS hides the glow too). Purely
// decorative: the glow is aria-hidden and never changes layout or focus.

import { useEffect, type ReactNode, type RefObject } from "react"
import { prefersReducedMotion } from "@/lib/motion"

const GLOW_W = 200
const GLOW_H = 140

export function SpotlightBorder({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`spotlight ${className}`}>
      <span aria-hidden="true" data-spotlight-glow className="spotlight-glow" />
      {children}
    </div>
  )
}

export function useSpotlight(formRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const form = formRef.current
    if (!form || prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return

    let frame = 0
    let x = 0
    let y = 0

    const paint = () => {
      frame = 0
      const glows = form.querySelectorAll<HTMLElement>("[data-spotlight-glow]")
      // Read every box first, then write every transform: no layout
      // thrashing (a read after a write would force the browser to
      // recalculate layout in the middle of the frame).
      const boxes = [...glows].map((glow) => glow.parentElement!.getBoundingClientRect())
      glows.forEach((glow, i) => {
        glow.style.transform = `translate3d(${x - boxes[i].left - GLOW_W / 2}px, ${y - boxes[i].top - GLOW_H / 2}px, 0)`
      })
    }
    const onMove = (event: PointerEvent) => {
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const onEnter = (event: PointerEvent) => {
      onMove(event)
      form.dataset.spotlight = "on"
    }
    const onLeave = () => {
      delete form.dataset.spotlight
    }

    form.addEventListener("pointermove", onMove)
    form.addEventListener("pointerenter", onEnter)
    form.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(frame)
      form.removeEventListener("pointermove", onMove)
      form.removeEventListener("pointerenter", onEnter)
      form.removeEventListener("pointerleave", onLeave)
    }
  }, [formRef])
}
