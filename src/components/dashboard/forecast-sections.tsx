// The two forecast cards of the dashboard, with their three states:
// loading (pale placeholder rows in the card), error (message + retry),
// loaded (the same rows the landing page previews draw).
//
// The card itself stays on screen through every state; only what is
// inside it changes. So it keeps its label and roughly its size (the page
// does not jump), and its first-load entrance does not replay on every
// city switch.

import type { CurrentWeather, ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { SectionError } from "@/components/section-error"
import { CalendarIcon, ClockIcon, GlassCard } from "@/components/weather-ios/glass-card"
import { HourlyRow } from "@/components/weather-ios/hourly-glass"
import { DailyRows } from "@/components/weather-ios/daily-glass"

type SectionProps = {
  forecast: ApiState<ForecastResponse>
  current: ApiState<CurrentWeather>
  onRetry: () => void
  className?: string
}

// Pale blocks inside a glass card. No pulse under reduced motion.
const skeleton = "rounded-md bg-foreground/10 motion-safe:animate-pulse"

// "Сега" + 8 three-hour steps = the next 24 hours.
const HOURLY_COLUMNS = 9

export function HourlySection({ forecast, current, onRetry, className = "" }: SectionProps) {
  // The row waits for BOTH answers. If it were drawn from the forecast
  // alone and "Сега" were added in front a moment later, the phone's
  // sideways snapping would keep the old first hour in place and push
  // "Сега" out of view.
  const waiting = forecast.status === "loading" || (forecast.status === "loaded" && current.status === "loading")
  return (
    <GlassCard label="Следващите 24 часа" icon={<ClockIcon />} busy={waiting} className={className}>
      {forecast.status === "error" && <SectionError message={forecast.message} onRetry={onRetry} />}
      {waiting && (
        <>
          <span className="sr-only">Зареждане…</span>
          <div aria-hidden="true" className="flex justify-between gap-1 overflow-hidden">
            {Array.from({ length: HOURLY_COLUMNS }, (_, i) => (
              <div key={i} className="flex min-w-13 shrink-0 flex-col items-center gap-1.5 py-0.5">
                <span className={`h-4 w-7 ${skeleton}`} />
                <span className={`size-11 rounded-pill ${skeleton}`} />
                <span className={`h-4 w-6 ${skeleton}`} />
                <span className={`h-5 w-7 ${skeleton}`} />
              </div>
            ))}
          </div>
        </>
      )}
      {forecast.status === "loaded" && !waiting && (
        <HourlyRow
          // "Сега" needs the current reading too. If that one failed, the
          // row starts with the forecast instead of showing a gap.
          now={current.status === "loaded" ? current.data : null}
          hours={forecast.data.hourly}
          timezoneOffset={forecast.data.timezoneOffset}
          count={HOURLY_COLUMNS}
          size="lg"
          scroll
          showPop
        />
      )}
    </GlassCard>
  )
}

export function DailySection({ forecast, current, onRetry, className = "" }: SectionProps) {
  return (
    <GlassCard label="Прогноза за 5 дни" icon={<CalendarIcon />} busy={forecast.status === "loading"} className={className}>
      {forecast.status === "error" && <SectionError message={forecast.message} onRetry={onRetry} />}
      {forecast.status === "loading" && (
        <>
          <span className="sr-only">Зареждане…</span>
          <div aria-hidden="true" className="flex flex-col">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex h-12 items-center gap-3">
                <span className={`h-4 w-12 ${skeleton}`} />
                <span className={`size-10 rounded-pill ${skeleton}`} />
                <span className={`h-1.5 flex-1 ${skeleton}`} />
              </div>
            ))}
          </div>
        </>
      )}
      {forecast.status === "loaded" && (
        <DailyRows
          days={forecast.data.daily}
          nowTempC={current.status === "loaded" ? current.data.tempC : null}
          timezoneOffset={forecast.data.timezoneOffset}
          count={5}
          size="lg"
        />
      )}
    </GlassCard>
  )
}
