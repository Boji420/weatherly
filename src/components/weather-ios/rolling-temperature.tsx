"use client"

// A whole-degree temperature whose digits roll when the number changes
// (NumberFlow): "−3°".
//
// countUpOnView: start at 0° and roll to the real value the first time
// the number scrolls into view. The landing preview uses this; the
// dashboard won't (there the roll happens when you switch city).
//
// The roll uses our `nudge` timing; with reduced motion on, NumberFlow
// shows the new number without rolling.

import { useState } from "react"
import NumberFlow from "@number-flow/react"
import { numberFlowTiming } from "@/lib/motion"

type RollingTemperatureProps = {
  valueC: number
  countUpOnView?: boolean
  className?: string
}

export function RollingTemperature({ valueC, countUpOnView = false, className = "" }: RollingTemperatureProps) {
  const target = Math.round(valueC)
  const [inView, setInView] = useState(!countUpOnView)

  return (
    <span
      className={className}
      // Watches for the element entering the screen, once.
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
      <NumberFlow
        {...numberFlowTiming}
        value={inView ? target : 0}
        locales="bg-BG"
        format={{ maximumFractionDigits: 0 }}
        suffix="°"
      />
    </span>
  )
}
