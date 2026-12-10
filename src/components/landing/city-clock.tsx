"use client"

// A city's local time, "14:32", for the live city cards. It moves on
// every new minute.
//
// Like the Sofia clock, it appears only once the page runs in the
// browser (build spec Part F, item 5): server and browser would print
// different minutes and React would report a mismatch. The server sends a
// blank of the same width instead (5 characters, monospaced).
//
// The city's time comes from its offset from UTC (OpenWeatherMap's
// `timezone`, Part F item 6), not from the visitor's own clock.

import { useSyncExternalStore } from "react"

const clockFormat = new Intl.DateTimeFormat("bg-BG", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
})

// Ticks exactly at the start of each minute.
function subscribe(onTick: () => void) {
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    onTick()
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  return () => clearTimeout(timer)
}
const currentMinute = () => Math.floor(Date.now() / 60_000)
const noTimeOnServer = () => null

export function CityClock({ timezoneOffset }: { timezoneOffset: number }) {
  const minute = useSyncExternalStore(subscribe, currentMinute, noTimeOnServer)
  if (minute === null) return <span className="inline-block w-[5ch]" />

  // Shift UTC by the city's offset, then print it as UTC: that is the
  // city's wall clock.
  const parts = clockFormat.formatToParts(new Date(minute * 60_000 + timezoneOffset * 1000))
  const hour = parts.find((part) => part.type === "hour")?.value ?? ""
  const minutes = parts.find((part) => part.type === "minute")?.value ?? ""
  return <span className="inline-block w-[5ch]">{`${hour}:${minutes}`}</span>
}
