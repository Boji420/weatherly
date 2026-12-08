// The 5-day list. The days themselves are worked out on the server
// (lib/forecast.ts groups the 3-hour readings by the city's local date);
// this only draws them.

import Image from "next/image"
import type { DailyForecast as Day, ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { SectionError } from "@/components/section-error"
import { cityToday, degrees, shortDate, weekdayName } from "@/lib/format"

type Props = { state: ApiState<ForecastResponse>; onRetry: () => void }

export function DailyForecast({ state, onRetry }: Props) {
  return (
    <section
      aria-labelledby="daily-heading"
      aria-busy={state.status === "loading"}
      className="rounded-2xl border border-foreground/10 p-5 sm:p-6"
    >
      <h2 id="daily-heading" className="text-lg font-semibold">
        Прогноза за 5 дни
      </h2>
      <div className="mt-2">
        {state.status === "loading" && <ListSkeleton />}
        {state.status === "error" && (
          <div className="mt-2">
            <SectionError message={state.message} onRetry={onRetry} />
          </div>
        )}
        {state.status === "loaded" && (
          <DayList days={state.data.daily} timezoneOffset={state.data.timezoneOffset} />
        )}
      </div>
    </section>
  )
}

function DayList({ days, timezoneOffset }: { days: Day[]; timezoneOffset: number }) {
  // "Днес" only if the first day really is today in THAT city. Just after
  // midnight in Tokyo it is still yesterday in Sofia, and vice versa.
  const today = cityToday(timezoneOffset)

  return (
    <ul className="divide-y divide-foreground/10">
      {days.map((day) => (
        <li key={day.date} className="flex items-center gap-3 py-2">
          <div className="min-w-0 flex-1">
            {/* Intl writes weekdays lowercase, as Bulgarian does mid-sentence;
                as a standalone label it is capitalised, by CSS only. */}
            <p className="font-medium first-letter:uppercase">
              {day.date === today ? "Днес" : weekdayName(day.date)}
            </p>
            <p className="text-xs text-foreground/60">{shortDate(day.date)}</p>
          </div>
          {day.icon && (
            <Image
              src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
              alt={day.condition}
              title={day.condition}
              width={48}
              height={48}
              unoptimized
              className="size-12 shrink-0"
            />
          )}
          <p className="w-24 shrink-0 text-right tabular-nums">
            <span className="text-foreground/60">{degrees(day.minC)}</span>
            <span aria-hidden="true" className="mx-1.5 text-foreground/30">/</span>
            <span className="font-semibold">{degrees(day.maxC)}</span>
          </p>
        </li>
      ))}
    </ul>
  )
}

function ListSkeleton() {
  const block = "rounded-md bg-foreground/10 motion-safe:animate-pulse"
  return (
    <div className="divide-y divide-foreground/10">
      <span className="sr-only">Зареждане…</span>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} aria-hidden="true" className="flex h-16 items-center gap-3 py-2">
          <div className="flex flex-1 flex-col gap-1.5">
            <div className={`h-4 w-24 ${block}`} />
            <div className={`h-3 w-12 ${block}`} />
          </div>
          <div className={`size-10 rounded-full ${block}`} />
          <div className={`h-4 w-20 ${block}`} />
        </div>
      ))}
    </div>
  )
}
