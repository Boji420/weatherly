"use client"

// "12": how many minutes ago a weather reading was taken, for the final
// call to action's line "Последно измерване: преди 12 мин." (build spec
// Part F, item 7).
//
// Honest on purpose: it counts from `observedAt`, the moment the weather
// station's reading was taken (OpenWeatherMap's `dt`), NOT from when our
// cache last refreshed. It moves on every minute, in the browser only
// (a blank of the same width before that).
// Under one minute it says 1: "преди 0 мин." would read oddly.

import { useSyncExternalStore } from "react"
import { currentMinute, serverMinute, subscribeToMinutes } from "@/lib/minute-clock"

export function MinutesAgo({ observedAt }: { observedAt: number }) {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, serverMinute)
  if (minute === null) return <span className="inline-block w-[2ch]" />
  const minutes = Math.max(1, Math.round((minute * 60 - observedAt) / 60))
  return <span>{minutes}</span>
}
