// Current conditions for the selected city.
//
// This component does not fetch anything. The dashboard fetches and hands
// over the state; this only draws it. The city name comes from the search
// selection, so it is visible even while the weather is loading or failed.

import Image from "next/image"
import type { ReactNode } from "react"
import type { CitySearchResult, CurrentWeather } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { SectionError } from "@/components/section-error"
import { degrees, windSpeed } from "@/lib/format"

type Props = {
  city: CitySearchResult
  state: ApiState<CurrentWeather>
  onRetry: () => void
  // The save button, passed in by the dashboard. The card only decides
  // where it goes, not what it does.
  action?: ReactNode
}

export function CurrentWeatherCard({ city, state, onRetry, action }: Props) {
  return (
    <section
      aria-busy={state.status === "loading"}
      className="rounded-2xl border border-border p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-semibold">
          {city.name}
          <span className="ml-2 text-base font-normal text-muted">
            {city.country}
          </span>
        </h1>
        {action}
      </div>

      <div className="mt-4">
        {state.status === "loading" && <CardSkeleton />}
        {state.status === "error" && (
          <SectionError message={state.message} onRetry={onRetry} />
        )}
        {state.status === "loaded" && <CardBody weather={state.data} />}
      </div>
    </section>
  )
}

function CardBody({ weather }: { weather: CurrentWeather }) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-3">
        {weather.icon && (
          <Image
            // OpenWeatherMap's own icon. Unoptimized: it is a tiny PNG, so
            // routing it through Vercel's image optimiser gains nothing.
            src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
            alt="" // decorative: the description text right next to it says the same
            width={80}
            height={80}
            unoptimized
            className="-ml-3 size-20 shrink-0"
          />
        )}
        <div>
          <p className="text-5xl font-semibold tracking-tight">{degrees(weather.tempC)}</p>
          <p className="mt-1 text-muted first-letter:uppercase">
            {weather.description}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-4 text-sm sm:gap-8">
        <div>
          <dt className="text-muted">Усеща се като</dt>
          <dd className="mt-0.5 text-base font-medium">{degrees(weather.feelsLikeC)}</dd>
        </div>
        <div>
          <dt className="text-muted">Влажност</dt>
          <dd className="mt-0.5 text-base font-medium">{weather.humidity}%</dd>
        </div>
        <div>
          <dt className="text-muted">Вятър</dt>
          <dd className="mt-0.5 text-base font-medium">
            {windSpeed(weather.windMs)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

// Grey blocks the same size and position as the real content, so the
// layout does not jump when the data arrives. motion-safe: the pulse is
// switched off for visitors who ask their system for reduced motion.
function CardSkeleton() {
  const block = "rounded-md bg-surface-strong motion-safe:animate-pulse"
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <span className="sr-only">Зареждане…</span>
      <div aria-hidden="true" className="flex items-center gap-3">
        <div className={`size-16 rounded-full ${block}`} />
        <div className="flex flex-col gap-2">
          <div className={`h-12 w-24 ${block}`} />
          <div className={`h-4 w-32 ${block}`} />
        </div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-3 gap-4 sm:gap-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className={`h-4 w-16 ${block}`} />
            <div className={`h-5 w-10 ${block}`} />
          </div>
        ))}
      </div>
    </div>
  )
}
