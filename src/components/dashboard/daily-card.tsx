"use client"

// "Прогноза за 5 дни" (spec J7): one row per day with the weekday and
// date (the city's calendar), the day's Meteocon, low and high, the iOS
// range bar (each day's bar placed on the 5-day overall range, coloured
// cool -> warm; the same RangeBar as the landing page), and the day's
// highest chance of rain or snow.

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { cityToday, degrees, percent, shortDate, weekdayShort } from "@/lib/format"
import { SectionError } from "@/components/section-error"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { RangeBar } from "@/components/weather-ios/daily-glass"
import { DashCard } from "./dash-card"
import { DropIcon } from "./dash-icons"

const DAYS = 5
const skeleton = "rounded-md bg-dash-raised motion-safe:animate-pulse"

type Props = { forecast: ApiState<ForecastResponse>; current: ApiState<CurrentWeather>; onRetry: () => void }

export function DailyCard({ forecast, current, onRetry }: Props) {
  return (
    <DashCard area="daily" title="Прогноза за 5 дни">
      {forecast.status === "error" && <SectionError message={forecast.message} onRetry={onRetry} />}
      {forecast.status === "loading" && (
        <>
          <span className="sr-only">Зареждане…</span>
          <div aria-hidden="true" className="flex h-[220px] flex-col justify-between">
            {Array.from({ length: DAYS }, (_, i) => (
              <span key={i} className={`h-7 w-full ${skeleton}`} />
            ))}
          </div>
        </>
      )}
      {forecast.status === "loaded" && (
        <DailyList forecast={forecast.data} nowTempC={current.status === "loaded" ? current.data.tempC : null} />
      )}
    </DashCard>
  )
}

function DailyList({ forecast, nowTempC }: { forecast: ForecastResponse; nowTempC: number | null }) {
  const days = forecast.daily.slice(0, DAYS)
  const today = cityToday(forecast.timezoneOffset)
  // The shared track: coldest to warmest of all five days (and the current
  // temperature, so today's dot stays on its bar).
  const nowList = nowTempC === null ? [] : [nowTempC]
  const coldest = Math.min(...nowList, ...days.map((day) => day.minC))
  const warmest = Math.max(...nowList, ...days.map((day) => day.maxC))
  const span = Math.max(warmest - coldest, 1)
  const position = (celsius: number) => (celsius - coldest) / span

  return (
    <ol className="flex flex-col">
      {days.map((day, index) => {
        const isToday = day.date === today
        const nowHere = isToday ? nowTempC : null
        const low = nowHere === null ? day.minC : Math.min(day.minC, nowHere)
        const high = nowHere === null ? day.maxC : Math.max(day.maxC, nowHere)
        const start = position(low)
        return (
          <li key={day.date} className={`flex h-11 items-center gap-1.5 text-[14px] sm:gap-2 ${index > 0 ? "border-t border-dash-line" : ""}`}>
            {/* Weekday over the date: keeps the column narrow so the range
                bar gets the room. */}
            <span className="flex w-11 shrink-0 flex-col leading-4 font-medium">
              {isToday ? "Днес" : weekdayShort(day.date)}
              <span className="text-[11px] font-normal text-muted">{shortDate(day.date)}</span>
            </span>
            <WeatherIcon icon={day.icon} label={day.condition} className="size-7 shrink-0" />
            <span className="w-8 shrink-0 text-right text-muted tabular-nums">{degrees(low)}</span>
            <RangeBar start={start} width={Math.max(position(high) - start, 0.04)} dot={nowHere === null ? null : position(nowHere)} />
            <span className="w-8 shrink-0 font-medium tabular-nums">{degrees(high)}</span>
            <span className="flex w-10 shrink-0 items-center justify-end gap-0.5 text-[12px] text-muted tabular-nums">
              <DropIcon />
              {percent(day.maxPop)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
