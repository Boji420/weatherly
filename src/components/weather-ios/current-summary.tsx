// The iOS Weather "hero block": no card, straight on the sky. City name,
// a huge thin temperature, the condition, and today's high and low
// (spec DESIGN DIRECTION, dashboard item 2).
//
// size: "lg" for a desktop window, "sm" for a phone screen.

import { degrees } from "@/lib/format"
import { RollingTemperature } from "./rolling-temperature"

type CurrentSummaryProps = {
  city: string
  tempC: number
  description: string // Bulgarian, from OpenWeatherMap with lang=bg
  highC: number
  lowC: number
  size: "lg" | "sm"
  countUpOnView?: boolean
}

const SIZES = {
  lg: { city: "fs-28", temp: "fs-112", line: "fs-20", range: "fs-17" },
  sm: { city: "fs-20", temp: "fs-64", line: "fs-14", range: "fs-13" },
} as const

export function CurrentSummary({ city, tempC, description, highC, lowC, size, countUpOnView }: CurrentSummaryProps) {
  const s = SIZES[size]
  return (
    <div className="flex flex-col text-on-sky">
      <p className={`${s.city} font-medium tracking-[-0.02em]`}>{city}</p>
      {/* Inter at weight 200: the thin numeral is the iOS signature. */}
      <RollingTemperature
        valueC={tempC}
        countUpOnView={countUpOnView}
        className={`${s.temp} leading-none font-extralight tracking-[-0.04em]`}
      />
      {/* OpenWeatherMap writes "предимно облачно"; first-letter makes it
          "Предимно облачно" without changing the data. */}
      <p className={`${s.line} mt-1 font-medium first-letter:uppercase`}>{description}</p>
      <p className={`${s.range} mt-0.5 font-medium text-on-sky-muted`}>
        Макс. {degrees(highC)} Мин. {degrees(lowC)}
      </p>
    </div>
  )
}
