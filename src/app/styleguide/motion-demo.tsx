"use client"

// Press the button and a dot crosses each track, one track per motion
// token, so the durations and curves can be compared side by side.
//
// The dots move with transform only (never `left`), and take their
// duration and curve from the CSS variables that layout.tsx copied from
// src/lib/motion.ts. With reduced motion switched on in the OS, the dots
// jump instead of glide: that is globals.css doing its job.

import { useState } from "react"
import { motion, motionVar, type MotionName } from "@/lib/motion"

// Only the short ones: a 50-second drift would just look frozen here.
const NAMES = (Object.keys(motion) as MotionName[]).filter(
  (name) => motion[name].duration <= 3000,
)

export function MotionDemo() {
  const [moved, setMoved] = useState(false)

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => setMoved((value) => !value)}
        className="self-start rounded-sm bg-accent px-4 py-2 type-small text-background transition-opacity hover:opacity-90"
      >
        Play motion tokens
      </button>
      <ul className="flex flex-col gap-3">
        {NAMES.map((name) => (
          <li key={name} className="grid gap-1 sm:grid-cols-[220px_1fr] sm:items-center sm:gap-4">
            <span className="font-mono text-[13px]">
              {name} <span className="text-muted">· {motion[name].duration}ms</span>
            </span>
            <div className="relative h-4 rounded-pill bg-surface-strong">
              {/* Moving wrapper: as wide as the track minus the dot, so
                  translateX(100%) lands the dot exactly at the end. */}
              <div className="w-[calc(100%-16px)]">
                <div
                  className="transition-transform"
                  style={{
                    transform: moved ? "translateX(100%)" : "translateX(0)",
                    transitionDuration: motionVar(name, "duration"),
                    transitionTimingFunction: motionVar(name, "ease"),
                  }}
                >
                  <span className="block size-4 rounded-pill bg-accent" />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
