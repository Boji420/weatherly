// "Следващите 24 часа" in a glass card: a row of hour, icon, temperature.
// The first column is "Сега", using the CURRENT reading, as iOS does; the
// rest are the forecast's 3-hour steps.
//
// Two uses:
// - the landing previews: a fixed number of columns spread across the
//   card (`count`), nothing else;
// - the dashboard (`scroll`): all 8 steps, i.e. the full 24 hours. On a
//   wide screen they spread across the card; on a phone the row slides
//   sideways (snapping to each hour). Under each icon, the chance of rain
//   or snow when there is any (`showPop`).

import type { HourlyBlock } from "@/types/weather"
import { cityHour, degrees, percent } from "@/lib/format"
import { ClockIcon, GlassCard } from "./glass-card"
import { WeatherIcon } from "./weather-icon"

type HourlyGlassProps = {
  // The current reading for "Сега". null on the dashboard when the current
  // reading failed: then the row simply starts with the forecast.
  now: { tempC: number; icon: string; description: string } | null
  hours: HourlyBlock[]
  timezoneOffset: number
  count: number // how many columns, including "Сега"
  size: "lg" | "sm"
  className?: string
  scroll?: boolean
  showPop?: boolean
}

const SIZES = {
  lg: { time: "fs-14", icon: "size-11", temp: "fs-17" },
  sm: { time: "fs-11", icon: "size-8", temp: "fs-13" },
} as const

export function HourlyGlass({ className, ...rowProps }: HourlyGlassProps) {
  return (
    <GlassCard label="Следващите 24 часа" icon={<ClockIcon />} size={rowProps.size} className={className}>
      <HourlyRow {...rowProps} />
    </GlassCard>
  )
}

// Just the row, without the card: the dashboard puts it in its own card,
// which stays on screen while a new city loads.
export function HourlyRow({ now, hours, timezoneOffset, count, size, scroll = false, showPop = false }: Omit<HourlyGlassProps, "className">) {
  const s = SIZES[size]
  const columns = [
    ...(now ? [{ key: "now", label: "Сега", icon: now.icon, condition: now.description, tempC: now.tempC, pop: null }] : []),
    ...hours.slice(0, count - (now ? 1 : 0)).map((hour) => ({
      key: String(hour.time),
      label: cityHour(hour.time, timezoneOffset),
      icon: hour.icon,
      condition: hour.condition,
      tempC: hour.tempC,
      pop: hour.pop,
    })),
  ]

  // The rain-chance line only appears if at least one hour has a chance.
  const popLine = showPop && columns.some((column) => column.pop !== null && column.pop > 0)

  return (
    <ol
      className={
        scroll
          ? // -mx/px: the row may slide under the card's padding, to the
            // edge. scroll-px: the snapping respects that padding, so the
            // first column ("Сега") is not snapped out of view.
            "-mx-4 flex snap-x justify-between gap-1 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:thin]"
          : "flex justify-between"
      }
    >
      {columns.map((column) => (
        <li
          key={column.key}
          className={`flex flex-col items-center gap-0.5 ${scroll ? "min-w-13 shrink-0 snap-start" : ""}`}
        >
          <span className={`${s.time} font-medium ${column.key === "now" ? "" : "text-muted"}`}>{column.label}</span>
          {/* "Сега" gets the moving icon (still under reduced motion). */}
          <WeatherIcon icon={column.icon} label={column.condition} className={s.icon} animated={scroll && column.key === "now"} />
          {popLine && (
            // In every column (empty if 0%), so all columns stay the same height.
            <span className="h-4 fs-12 leading-4 font-semibold text-muted">
              {column.pop !== null && column.pop > 0 && (
                <>
                  <span className="sr-only">Вероятност за валежи </span>
                  {percent(column.pop)}
                </>
              )}
            </span>
          )}
          <span className={`${s.temp} font-medium`}>{degrees(column.tempC)}</span>
        </li>
      ))}
    </ol>
  )
}
