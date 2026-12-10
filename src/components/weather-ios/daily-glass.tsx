// "Прогноза за 5 дни" with iOS range bars: the signature detail
// (spec DESIGN DIRECTION, dashboard item 5).
//
// How a range bar works, in plain words:
// - Every row has the same grey track. The track's left end is the
//   COLDEST temperature of all the days shown, its right end the WARMEST.
// - Each day's coloured part starts at that day's low and ends at its
//   high, so you can compare days at a glance: a cold day's bar sits to
//   the left, a warm day's to the right, a day with a big swing is long.
// - The colour runs cold blue -> warm peach across the WHOLE track; each
//   bar shows only its own slice of it, so a warm bar is warm-coloured.
// - Today's row has a small dot at the current temperature.

import type { DailyForecast } from "@/types/weather"
import { cityToday, degrees, weekdayShort } from "@/lib/format"
import { CalendarIcon, GlassCard } from "./glass-card"
import { WeatherIcon } from "./weather-icon"

type DailyGlassProps = {
  days: DailyForecast[]
  // The current temperature, for today's dot. null on the dashboard when
  // the current reading failed: then there is no dot.
  nowTempC: number | null
  timezoneOffset: number
  count: number
  size: "lg" | "sm"
  className?: string
}

const SIZES = {
  lg: { row: "h-12 gap-3 fs-16", day: "w-12", icon: "size-10", num: "w-9" },
  sm: { row: "h-9 gap-2 fs-13", day: "w-9", icon: "size-7", num: "w-7" },
} as const

export function DailyGlass({ className, ...rowProps }: DailyGlassProps) {
  return (
    <GlassCard label="Прогноза за 5 дни" icon={<CalendarIcon />} size={rowProps.size} className={className}>
      <DailyRows {...rowProps} />
    </GlassCard>
  )
}

// Just the list, without the card (see HourlyRow).
export function DailyRows({ days, nowTempC, timezoneOffset, count, size }: Omit<DailyGlassProps, "className">) {
  const s = SIZES[size]
  const shown = days.slice(0, count)
  const today = cityToday(timezoneOffset)

  // The track's two ends. The current temperature is included, so today's
  // dot can never fall off the end of its bar.
  const nowList = nowTempC === null ? [] : [nowTempC]
  const coldest = Math.min(...nowList, ...shown.map((day) => day.minC))
  const warmest = Math.max(...nowList, ...shown.map((day) => day.maxC))
  const span = Math.max(warmest - coldest, 1) // never divide by zero
  const position = (celsius: number) => (celsius - coldest) / span // 0..1

  return (
    <ol className="flex flex-col">
      {shown.map((day, index) => {
        const isToday = day.date === today
        const nowHere = isToday ? nowTempC : null // today's dot, if any
        const low = nowHere === null ? day.minC : Math.min(day.minC, nowHere)
        const high = nowHere === null ? day.maxC : Math.max(day.maxC, nowHere)
        const start = position(low)
        const width = Math.max(position(high) - start, 0.04)
        return (
          <li
            key={day.date}
            className={`flex items-center ${s.row} ${index > 0 ? "border-t border-foreground/10" : ""}`}
          >
            <span className={`${s.day} font-medium`}>{isToday ? "Днес" : weekdayShort(day.date)}</span>
            <WeatherIcon icon={day.icon} label={day.condition} className={s.icon} />
            <span className={`${s.num} text-right font-medium text-muted`}>{degrees(low)}</span>
            <RangeBar start={start} width={width} dot={nowHere === null ? null : position(nowHere)} />
            <span className={`${s.num} font-medium`}>{degrees(high)}</span>
          </li>
        )
      })}
    </ol>
  )
}

// One day's bar on the shared track (explained at the top of this file).
// start and width are fractions of the track (0..1); dot is where today's
// current temperature sits, or null for no dot. Also used by the
// dashboard's 5-day card.
export function RangeBar({ start, width, dot }: { start: number; width: number; dot: number | null }) {
  return (
    <span className="relative h-1.5 flex-1 rounded-pill bg-foreground/10">
      <span
        className="absolute inset-y-0 rounded-pill"
        style={{
          left: `${start * 100}%`,
          width: `${width * 100}%`,
          // The full cold->warm gradient, stretched to the whole track and
          // shifted so this bar shows its own slice.
          backgroundImage: "var(--temp-gradient)",
          backgroundSize: `${100 / width}% 100%`,
          backgroundPosition: width < 1 ? `${(start / (1 - width)) * 100}% 0` : "0 0",
        }}
      />
      {dot !== null && (
        <span
          className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-background ring-1 ring-foreground/30"
          style={{ left: `${dot * 100}%` }}
        />
      )}
    </span>
  )
}
