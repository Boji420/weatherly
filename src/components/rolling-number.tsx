"use client"

// A whole number whose digits roll when it changes (NumberFlow), written
// the Bulgarian way. Used for the temperatures ("−3°") and the night
// stats ("40").
//
// countUpOnView: start at 0 and roll to the real value the first time
// the number scrolls into view (an IntersectionObserver watches for
// that, once). The roll uses our `nudge` timing; with reduced motion on,
// NumberFlow shows the final number without rolling.

import { useState } from "react"
import NumberFlow from "@number-flow/react"
import { numberFlowTiming } from "@/lib/motion"

type RollingNumberProps = {
  value: number
  suffix?: string
  countUpOnView?: boolean
  className?: string
}

export function RollingNumber({ value, suffix, countUpOnView = false, className = "" }: RollingNumberProps) {
  const [inView, setInView] = useState(!countUpOnView)

  return (
    <span
      className={className}
      ref={(element) => {
        if (!element || inView) return
        const observer = new IntersectionObserver(([entry]) => {
          if (entry?.isIntersecting) {
            setInView(true)
            observer.disconnect()
          }
        })
        observer.observe(element)
        return () => observer.disconnect()
      }}
    >
      {/* The sign is drawn by us as a real minus (U+2212); Intl would write a
          hyphen. The digits roll on the number without its sign. */}
      <NumberFlow
        {...numberFlowTiming}
        prefix={inView && value < 0 ? "−" : undefined}
        value={inView ? Math.abs(value) : 0}
        locales="bg-BG"
        format={{ maximumFractionDigits: 0 }}
        suffix={suffix}
      />
    </span>
  )
}
