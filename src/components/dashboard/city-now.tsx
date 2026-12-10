"use client"

// The right side of the top bar (spec J4): the city on screen, then a
// hairline, then ITS local time and date ("21:05", "чт, 10 дек."), not
// the visitor's and not Sofia's. The time comes from OpenWeatherMap's
// offset for that city (seconds east of UTC) and ticks every minute.
//
// Client-only, like the landing's clocks: the server and the browser
// would print different minutes, so the server sends a blank of the same
// width and the browser fills it in. Also blank until the city's offset
// is known (its weather is loading).

import { useSyncExternalStore } from "react"
import { currentMinute, serverMinute, subscribeToMinutes } from "@/lib/minute-clock"
import { countryName } from "@/lib/format"

const timeFormat = new Intl.DateTimeFormat("bg-BG", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" })
const dateFormat = new Intl.DateTimeFormat("bg-BG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })

type Props = { name: string; country: string; timezoneOffset: number | null }

export function CityNow({ name, country, timezoneOffset }: Props) {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, serverMinute)
  // Shift UTC by the city's offset, then print it as UTC: the city's wall clock.
  const local = minute === null || timezoneOffset === null ? null : new Date(minute * 60_000 + timezoneOffset * 1000)
  const parts = local ? timeFormat.formatToParts(local) : []
  const time = local ? `${parts.find((p) => p.type === "hour")?.value}:${parts.find((p) => p.type === "minute")?.value}` : null

  return (
    <div className="flex min-w-0 items-center gap-4">
      <p className="min-w-0 truncate text-[15px] font-medium">
        {name}
        {country && <span className="text-muted">, {countryName(country)}</span>}
      </p>
      <span aria-hidden="true" className="h-8 w-px shrink-0 bg-dash-line" />
      <p className="flex w-[11ch] shrink-0 flex-col items-end leading-tight">
        <span className="text-[18px] font-medium tabular-nums">{time ?? "\u00a0"}</span>
        <span className="text-[12px] text-muted">{local ? dateFormat.format(local) : "\u00a0"}</span>
      </p>
    </div>
  )
}
