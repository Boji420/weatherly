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

import { useId, type CSSProperties, type ReactNode } from "react"
import type { CitySearchResult, CurrentWeather, ForecastResponse } from "@/types/weather"
import type { ApiState } from "@/lib/use-api"
import { skyFor, type PaintFamily } from "@/lib/sky"
import { countryName, degrees, pressure, windDirection, windSpeed } from "@/lib/format"
import { seededRandom } from "@/lib/seeded-random"
import { forecastSentence } from "@/lib/summary"
import { PaintedSky } from "@/components/landing/painted-sky"
import { RollingNumber } from "@/components/rolling-number"
import { WeatherIcon } from "@/components/weather-icon"
import { SectionError } from "@/components/section-error"
import { WeatherParticles } from "./weather-particles"
import { cardPlacement } from "./dash-card"
import { WindArrow } from "./dash-icons"

type Props = {
  city: CitySearchResult
  state: ApiState<CurrentWeather>
  forecast: ApiState<ForecastResponse>
  // The last temperature shown (any city), so the digits can roll from it.
  heldTempC: number | null
  onRetry: () => void
  saveButton: ReactNode
  // h1 on the dashboard (the page's main heading). The landing page shows
  // the card inside its own sections, where it must not be a second h1.
  headingLevel?: "h1" | "h3"
}

const skeleton = "rounded-md bg-on-sky/20 motion-safe:animate-pulse"

export function CurrentCard({ city, state, forecast, heldTempC, onRetry, saveButton, headingLevel = "h1" }: Props) {
  const headingId = useId()
  const Heading = headingLevel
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
      className="current-card dash-rise relative isolate flex min-h-[400px] flex-col overflow-hidden rounded-lg text-on-sky xl:min-h-0"
    >
      {/* The sky: painted once the city's weather is known; a calm neutral
          gradient while loading or after an error. */}
      {sky ? (
        <PaintedSky paint={sky.paint} time={sky.isNight ? "night" : "day"} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "var(--ios-sky-neutral)" }} />
      )}
      {particles && <WeatherParticles kind={particles} />}
      <div aria-hidden="true" data-time={sky ? (sky.isNight ? "night" : "day") : undefined} className="current-wash absolute inset-0" />
      {sky?.isNight && <NightStars paint={sky.paint} />}

      <div key={`${city.lat},${city.lon}`} className="current-swap relative flex flex-1 flex-col p-5 @container">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Heading id={headingId} className="flex items-center gap-1.5 text-[22px] leading-7 font-semibold">
              <PinIcon />
              <span className="truncate">{city.name}</span>
            </Heading>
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
              {/* The text never shrinks; the icon gives way instead when a
                  long temperature ("−12°C") needs the room. */}
              <div className="shrink-0">
                {/* Fixed height: nothing below moves when the number lands.
                    Weight 400, "°C" set small and raised (review fix 5). */}
                <div className="flex h-[96px] items-center sm:h-[112px]">
                  {heldTempC !== null && (
                    <span
                      className={`flex items-start text-[88px] leading-none font-normal tracking-[-0.04em] tabular-nums transition-opacity motion-ui-slow sm:text-[104px] xl:text-[84px] min-[1440px]:text-[100px] ${data ? "" : "opacity-0"}`}
                    >
                      <RollingNumber value={Math.round(heldTempC)} />
                      {/* The wrapper has the number's font size, so its top offset is in
                          the number's em: it lines the °C up with the top of the
                          digits (not the top of the line box). */}
                      <span className="mt-[0.26em] ml-[0.04em] leading-none">
                        <span className="block text-[0.32em] leading-none tracking-normal">°C</span>
                      </span>
                    </span>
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
              {/* About twice the old size (review fix 5), as wide as the card
                  allows (cqw = 1% of the card's content width). The negative
                  margins let it spill into the padding instead of pushing the
                  temperature; a soft glow sits behind it. */}
              <div className="relative -my-6 -mr-5 aspect-square w-[min(56cqw,240px)] min-w-16 shrink xl:w-[min(54cqw,200px)]">
                {data && (
                  <>
                    <span aria-hidden="true" data-time={sky?.isNight ? "night" : "day"} className="current-glow absolute inset-[6%] rounded-full" />
                    <WeatherIcon icon={data.icon} label="" animated className="relative size-full" />
                  </>
                )}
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
              {/* Direction in words with an arrow, on its own line: never a
                  lone letter like "З" next to numbers (review fix 1). */}
              <Reading
                label="Вятър"
                value={
                  data ? (
                    <span className="flex items-center gap-1">
                      {windSpeed(data.windMs)}
                      {data.windDeg !== null && <WindArrow fromDegrees={data.windDeg} className="size-3.5" />}
                    </span>
                  ) : null
                }
                extra={
                  data && data.windDeg !== null ? (
                    <span className="mt-0.5 block text-[11px] leading-4 whitespace-nowrap text-on-sky-muted">
                      {windDirection(data.windDeg).from}
                    </span>
                  ) : null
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

function Reading({ label, value, extra }: { label: string; value: ReactNode | null; extra?: ReactNode }) {
  return (
    <div className="min-w-0 px-3 py-3 first:pl-4 sm:px-4 xl:px-2 xl:first:pl-3 min-[1440px]:px-4 min-[1440px]:first:pl-4">
      <dt className="text-[12px] leading-4 text-on-sky-muted">{label}</dt>
      <dd className="mt-1 text-[15px] leading-5 font-medium tabular-nums xl:text-[14px] min-[1440px]:text-[15px]">
        <span className="block truncate">{value ?? <span aria-hidden="true" className={`block h-4 w-14 ${skeleton}`} />}</span>
        {extra}
      </dd>
    </div>
  )
}

// Night only (review fix 5): small stars over the painting, each
// twinkling on its own slow loop (opacity only; still under reduced
// motion). Fewer and fainter the cloudier the sky. Fixed seed, so the
// server and the browser draw the same sky.
const STAR_STRENGTH: Record<PaintFamily, number> = { clear: 1, cloudy: 0.6, snow: 0.45, fog: 0.3, rain: 0.25, storm: 0.2 }
const STARS = (() => {
  const random = seededRandom(11)
  return Array.from({ length: 34 }, () => ({
    left: random() * 100,
    top: random() * 58, // the upper sky only, above the hills
    size: random() < 0.78 ? 1 : 2,
    duration: 3 + random() * 4,
    delay: random() * -7,
  }))
})()

function NightStars({ paint }: { paint: PaintFamily }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ opacity: STAR_STRENGTH[paint] }}>
      {STARS.map((star, index) => (
        <span
          key={index}
          className="star absolute rounded-pill bg-on-sky"
          style={
            {
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              "--twinkle-duration": `${star.duration}s`,
              "--twinkle-delay": `${star.delay}s`,
            } as CSSProperties
          }
        />
      ))}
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
