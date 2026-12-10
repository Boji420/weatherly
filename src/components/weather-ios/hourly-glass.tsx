// "Следващите 24 часа" in a glass card: a row of hour, icon, temperature.
// The first column is "Сега", using the CURRENT reading, as iOS does; the
// rest are the forecast's 3-hour steps.

import type { HourlyBlock } from "@/types/weather"
import { cityHour, degrees } from "@/lib/format"
import { ClockIcon, GlassCard } from "./glass-card"
import { WeatherIcon } from "./weather-icon"

type HourlyGlassProps = {
  now: { tempC: number; icon: string; description: string }
  hours: HourlyBlock[]
  timezoneOffset: number
  count: number // how many columns fit, including "Сега"
  size: "lg" | "sm"
  className?: string
}

const SIZES = {
  lg: { time: "fs-14", icon: "size-11", temp: "fs-17" },
  sm: { time: "fs-11", icon: "size-8", temp: "fs-13" },
} as const

export function HourlyGlass({ now, hours, timezoneOffset, count, size, className }: HourlyGlassProps) {
  const s = SIZES[size]
  const columns = [
    { key: "now", label: "Сега", icon: now.icon, condition: now.description, tempC: now.tempC },
    ...hours.slice(0, count - 1).map((hour) => ({
      key: String(hour.time),
      label: cityHour(hour.time, timezoneOffset),
      icon: hour.icon,
      condition: hour.condition,
      tempC: hour.tempC,
    })),
  ]

  return (
    <GlassCard label="Следващите 24 часа" icon={<ClockIcon />} size={size} className={className}>
      <ol className="flex justify-between">
        {columns.map((column) => (
          <li key={column.key} className="flex flex-col items-center gap-0.5">
            <span className={`${s.time} font-medium text-muted`}>{column.label}</span>
            <WeatherIcon icon={column.icon} label={column.condition} className={s.icon} />
            <span className={`${s.temp} font-medium`}>{degrees(column.tempC)}</span>
          </li>
        ))}
      </ol>
    </GlassCard>
  )
}
