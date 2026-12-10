"use client"

// Smooth scrolling for the landing page only (build spec A6, Part F
// item 10). Mounted in app/page.tsx, so it never runs on /dashboard.
//
// Lenis makes the mouse wheel glide instead of jumping in steps. GSAP's
// ScrollTrigger (the "Как работи" diagram) needs to know the scroll
// position at the same moment, so both run on ONE clock:
// - gsap.ticker (GSAP's frame loop) drives Lenis every frame;
// - every Lenis scroll tells ScrollTrigger to re-check its triggers;
// - lagSmoothing(0): GSAP must not "catch up" after a slow frame, or
//   the page would visibly jump.
//
// The header's section links ("Функции", "Как работи", "Карта") glide
// to their section too. They stop 52px early, so the sticky header
// doesn't cover the title: Lenis reads that from `scroll-padding-top`
// in globals.css.
//
// Reduced motion: Lenis is not started at all. The wheel and the links
// work natively, instantly.

import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { prefersReducedMotion, smoothScroll } from "@/lib/motion"
import { registerLenis } from "@/lib/scroll-lock"

export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return

    gsap.registerPlugin(ScrollTrigger)
    const lenis = new Lenis({ lerp: smoothScroll.lerp })
    // So an open bento panel can pause it (lib/scroll-lock.ts).
    registerLenis(lenis)

    lenis.on("scroll", ScrollTrigger.update)
    // GSAP's clock counts in seconds, Lenis in milliseconds.
    const onTick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(onTick)
    gsap.ticker.lagSmoothing(0)

    // One listener for every same-page link ("#features"...), wherever it
    // is: desktop header, phone menu, or anywhere else on the page.
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]')
      const hash = link?.getAttribute("href")
      if (!hash || hash === "#") return
      const target = document.getElementById(hash.slice(1))
      if (!target) return
      event.preventDefault()
      history.pushState(null, "", hash)
      // Two frames later: lets the phone menu close and release its
      // scroll lock first.
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          lenis.scrollTo(target, { lerp: smoothScroll.lerp }),
        ),
      )
    }
    document.addEventListener("click", onClick)

    return () => {
      document.removeEventListener("click", onClick)
      gsap.ticker.remove(onTick)
      registerLenis(null)
      lenis.destroy()
    }
  }, [])

  return null
}
