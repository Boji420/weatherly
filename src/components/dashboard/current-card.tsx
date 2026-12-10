"use client"

// The current-weather card (spec J5): the one colourful thing on the page.
//
// - Background: the painted sky (the landing's painting), chosen by the
//   CITY's condition and the city's own day or night (the "d"/"n" in
//   OpenWeatherMap's icon code), in both themes.
// - A dark wash over the painting keeps the white text readable on pale
//   skies (snow, fog); the bottom row sits on its own frosted strip.
// - Rain streaks or snowflakes when that is the real weather.
// - Content: city + country with the save star, the huge temperature
//   (rolling digits), "Усеща се като", a large animated Meteocon, the
//   condition, one sentence built from the forecast (lib/summary.ts), and
//   humidity, wind (speed + direction) and pressure.
// - City switch: the text fades in again (keyed by city) while the
//   temperature rolls from the old number to the new one.

import { useId, type ReactNode } from "react"
import type { CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { skyFor } from "@/lib/sky"
import { countryName, degrees, pressure, windDirection, windSpeed } from "@/lib/format"
import { forecastSentence } from "@/lib/summary"
import { PaintedSky } from "@/components/landing/painted-sky"
import { RollingTemperature } from "@/components/weather-ios/rolling-temperature"
import { WeatherIcon } from "@/components/weather-ios/weather-icon"
import { SectionError } from "@/components/section-error"
import { WeatherParticles } from "./weather-particles"
import { cardPlacement } from "./dash-card"

type Props = {
  city: CitySearchResult
  state: ApiState<CurrentWeather>
  forecast: ApiState<ForecastResponse>
  // The last temperature shown (any city), so the digits can roll from it.
  heldTempC: number | null
  onRetry: () => void
  saveButton: ReactNode
}

const skeleton = "rounded-md bg-on-sky/20 motion-safe:animate-pulse"

export function CurrentCard({ city, state, forecast, heldTempC, onRetry, saveButton }: Props) {
  const headingId = useId()
  const data = state.status === "loaded" ? state.data : null
  const sky = data ? skyFor(data.icon) : null
  const group = data?.icon.slice(0, 2) ?? ""
  const particles = ["09", "10", "11"].includes(group) ? "rain" : group === "13" ? "snow" : null
  const sentence =
    data && forecast.status === "loaded"
      ? forecastSentence(data, forecast.data.hourly, forecast.data.timezoneOffset)
      : null

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={state.status === "loading"}
      style={cardPlacement("current")}
      className="dash-rise relative isolate flex min-h-[400px] flex-col overflow-hidden rounded-lg text-on-sky xl:min-h-0"
    >
      {/* The sky: painted once the city's weather is known; a calm neutral
          gradient while loading or after an error. */}
      {sky ? (
        <PaintedSky paint={sky.paint} time={sky.isNight ? "night" : "day"} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "var(--ios-sky-neutral)" }} />
      )}
      {particles && <WeatherParticles kind={particles} />}
      <div aria-hidden="true" className="current-wash absolute inset-0" />

      <div key={`${city.lat},${city.lon}`} className="current-swap relative flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 id={headingId} className="flex items-center gap-1.5 text-[22px] leading-7 font-semibold">
              <PinIcon />
              <span className="truncate">{city.name}</span>
            </h1>
            <p className="pl-6 text-[14px] text-on-sky-muted">{countryName(city.country)}</p>
          </div>
          <div className="shrink-0">{saveButton}</div>
        </div>

        {state.status === "error" ? (
          <div className="glass my-auto self-center rounded-lg px-4 py-3 text-foreground">
            <SectionError message={state.message} onRetry={onRetry} />
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                {/* Fixed height: nothing below moves when the number lands. */}
                <div className="flex h-[96px] items-center sm:h-[112px]">
                  {heldTempC !== null && (
                    <RollingTemperature
                      valueC={heldTempC}
                      className={`text-[88px] leading-none font-extralight tracking-[-0.04em] transition-opacity motion-ui-slow sm:text-[104px] xl:text-[88px] min-[1440px]:text-[104px] ${data ? "" : "opacity-0"}`}
                    />
                  )}
                  {!data && (
                    <>
                      <span className="sr-only">Зареждане…</span>
                      {heldTempC === null && <span aria-hidden="true" className={`h-[70%] w-36 ${skeleton}`} />}
                    </>
                  )}
                </div>
                <p className="h-6 text-[16px] whitespace-nowrap text-on-sky-muted">
                  {data ? `Усеща се като ${degrees(data.feelsLikeC)}` : <span aria-hidden="true" className={`block h-4 w-32 ${skeleton}`} />}
                </p>
              </div>
              <div className="size-[104px] shrink-0 sm:size-[132px] xl:size-[88px] min-[1440px]:size-[120px]">
                {data && <WeatherIcon icon={data.icon} label="" animated className="size-full" />}
              </div>
            </div>

            <div className="mt-4 min-h-[68px]">
              {data ? (
                <>
                  <p className="text-[20px] leading-7 font-medium first-letter:uppercase">{data.description}</p>
                  {sentence && <p className="mt-1 text-[15px] leading-6 text-on-sky-muted">{sentence}</p>}
                </>
              ) : (
                <div aria-hidden="true" className="flex flex-col gap-2">
                  <span className={`h-6 w-40 ${skeleton}`} />
                  <span className={`h-4 w-56 ${skeleton}`} />
                </div>
              )}
            </div>

            {/* Columns sized by their content (auto), then stretched to fill:
                "Влажност" is the longest label, the wind the longest value. */}
            <dl className="current-strip mt-auto grid grid-cols-[auto_auto_auto] divide-x divide-on-sky/20 rounded-md">
              <Reading label="Влажност" value={data ? `${data.humidity}%` : null} />
              <Reading
                label="Вятър"
                value={
                  data
                    ? data.windDeg === null
                      ? windSpeed(data.windMs)
                      : (
                          <>
                            {windSpeed(data.windMs)}{" "}
                            <abbr title={`${windDirection(data.windDeg).long} вятър`} className="no-underline">
                              {windDirection(data.windDeg).short}
                            </abbr>
                          </>
                        )
                    : null
                }
              />
              <Reading label="Налягане" value={data ? (data.pressureHpa === null ? "—" : pressure(data.pressureHpa)) : null} />
            </dl>
          </>
        )}
      </div>
    </section>
  )
}

function Reading({ label, value }: { label: string; value: ReactNode | null }) {
  return (
    <div className="min-w-0 px-3 py-3 first:pl-4 sm:px-4 xl:px-2.5 xl:first:pl-3 min-[1440px]:px-4 min-[1440px]:first:pl-4">
      <dt className="text-[12px] leading-4 text-on-sky-muted">{label}</dt>
      <dd className="mt-1 truncate text-[15px] leading-5 font-medium xl:text-[14px] min-[1440px]:text-[15px]">
        {value ?? <span aria-hidden="true" className={`block h-4 w-14 ${skeleton}`} />}
      </dd>
    </div>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M10 18s-5.5-5.2-5.5-9.3a5.5 5.5 0 0 1 11 0C15.5 12.8 10 18 10 18Z" />
      <circle cx="10" cy="8.6" r="1.9" />
    </svg>
  )
}
