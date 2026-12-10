// OpenWeatherMap, for SERVER code only: current weather and the 5-day
// forecast.
//
// Two places need them:
// - the /api/weather and /api/forecast routes (the dashboard asks them
//   from the browser)
// - the landing page, which fetches Sofia on the server and sends the
//   finished HTML (build spec Part F, item 4)
// Both call these functions, so the key handling, the caching and the
// error mapping exist exactly once (in callOpenWeather below).
//
// "server-only" makes the build FAIL if a browser component ever imports
// this file. That is a second lock on the API key, on top of it having
// no NEXT_PUBLIC_ prefix.

import "server-only"
import type { ApiErrorCode } from "@/lib/errors"
import { toDaily, toHourly } from "@/lib/forecast"
import type {
  CurrentWeather,
  ForecastResponse,
  OpenWeatherCurrentResponse,
  OpenWeatherForecastResponse,
} from "@/types/weather"

// Only the free endpoints. /data/3.0/onecall needs a payment card, which
// the brief forbids.
const CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather"
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast"
const CACHE_SECONDS = 600 // 10 minutes: protects the free quota

export type WeatherLocation = { city: string } | { lat: number; lon: number }

// Either the weather, or a deliberate error: an HTTP status for our own
// response plus a stable code. Never the upstream's raw error.
export type Coordinates = { lat: number; lon: number }

export type Failure = { ok: false; status: number; code: ApiErrorCode; message: string }
export type Result<T> = { ok: true; data: T } | Failure

export type CurrentWeatherResult = Result<CurrentWeather>
export type ForecastResult = Result<ForecastResponse>

function fail(status: number, code: ApiErrorCode, message: string): Failure {
  return { ok: false, status, code, message }
}

// response.json() gives back data TypeScript knows nothing about. Instead of
// just trusting it, we check the fields we rely on actually exist.
function isCurrentResponse(data: unknown): data is OpenWeatherCurrentResponse {
  if (typeof data !== "object" || data === null) return false
  const d = data as Record<string, unknown>
  const main = d.main as Record<string, unknown> | undefined
  return (
    typeof d.name === "string" &&
    typeof d.dt === "number" &&
    typeof d.timezone === "number" &&
    Array.isArray(d.weather) &&
    typeof main?.temp === "number" &&
    typeof main?.feels_like === "number" &&
    typeof main?.humidity === "number" &&
    typeof (d.wind as Record<string, unknown> | undefined)?.speed === "number" &&
    typeof (d.coord as Record<string, unknown> | undefined)?.lat === "number" &&
    typeof (d.coord as Record<string, unknown> | undefined)?.lon === "number"
  )
}

function isForecastResponse(data: unknown): data is OpenWeatherForecastResponse {
  if (typeof data !== "object" || data === null) return false
  const d = data as Record<string, unknown>
  const city = d.city as Record<string, unknown> | undefined
  if (typeof city?.timezone !== "number" || !Array.isArray(d.list)) return false

  // Every reading must have what lib/forecast.ts reads.
  return d.list.every((raw: unknown) => {
    if (typeof raw !== "object" || raw === null) return false
    const item = raw as Record<string, unknown>
    const main = item.main as Record<string, unknown> | undefined
    return (
      typeof item.dt === "number" &&
      typeof item.pop === "number" &&
      Array.isArray(item.weather) &&
      typeof main?.temp === "number" &&
      typeof main?.temp_min === "number" &&
      typeof main?.temp_max === "number"
    )
  })
}

// Translates OpenWeatherMap's shape into ours.
function toCurrentWeather(raw: OpenWeatherCurrentResponse): CurrentWeather {
  const condition = raw.weather[0]
  return {
    city: raw.name,
    country: raw.sys.country ?? "",
    lat: raw.coord.lat,
    lon: raw.coord.lon,
    tempC: raw.main.temp,
    feelsLikeC: raw.main.feels_like,
    condition: condition?.main ?? "",
    description: condition?.description ?? "",
    icon: condition?.icon ?? "",
    humidity: raw.main.humidity,
    windMs: raw.wind.speed,
    observedAt: raw.dt,
    timezoneOffset: raw.timezone,
    // Optional upstream fields: used only if they really are numbers.
    pressureHpa: numberOrNull(raw.main.pressure),
    visibilityM: numberOrNull(raw.visibility),
    sunrise: numberOrNull(raw.sys.sunrise),
    sunset: numberOrNull(raw.sys.sunset),
  }
}

// The response was only checked for the fields we cannot do without.
// These extra ones are checked here, one by one: anything that is not a
// real number becomes null and the tile shows "—" instead of breaking.
function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

// The one place that talks to OpenWeatherMap. It adds the key, units and
// Bulgarian language, caches for 10 minutes, and turns every failure into
// one of our own error codes. `isValid` checks the response really has
// the shape we rely on before anything reads it.
async function callOpenWeather<Raw>(
  endpoint: string,
  params: Record<string, string>,
  isValid: (data: unknown) => data is Raw,
): Promise<Result<Raw>> {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    // Logs the fact, never the value.
    console.error("[openweather] OPENWEATHER_API_KEY is not set")
    return fail(500, "MISCONFIGURED", "Server is misconfigured")
  }

  // URLSearchParams encodes special characters, so "São Paulo" or
  // "Велико Търново" reach the API intact.
  const url = new URL(endpoint)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  url.searchParams.set("units", "metric")
  url.searchParams.set("lang", "bg")
  url.searchParams.set("appid", apiKey)

  let upstream: Response
  try {
    upstream = await fetch(url, { next: { revalidate: CACHE_SECONDS } })
  } catch {
    // Network failure, DNS, timeout. We do not log the error object because
    // some runtimes include the request URL in it, and the URL holds the key.
    console.error("[openweather] Could not reach OpenWeatherMap")
    return fail(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  if (upstream.status === 401) {
    console.error("[openweather] OpenWeatherMap rejected the API key (401)")
    return fail(500, "MISCONFIGURED", "Server is misconfigured")
  }
  if (upstream.status === 404) {
    return fail(404, "CITY_NOT_FOUND", "City not found")
  }
  if (!upstream.ok) {
    console.error(`[openweather] OpenWeatherMap returned ${upstream.status}`)
    return fail(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  let data: unknown
  try {
    data = await upstream.json()
  } catch {
    return fail(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }
  if (!isValid(data)) {
    console.error("[openweather] OpenWeatherMap response had an unexpected shape")
    return fail(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }
  return { ok: true, data }
}

export async function fetchCurrentWeather(
  location: WeatherLocation,
): Promise<CurrentWeatherResult> {
  const params: Record<string, string> =
    "city" in location
      ? { q: location.city }
      : { lat: String(location.lat), lon: String(location.lon) }

  const result = await callOpenWeather(CURRENT_URL, params, isCurrentResponse)
  return result.ok ? { ok: true, data: toCurrentWeather(result.data) } : result
}

// 40 readings, one every 3 hours, turned into the next 24 hours and 5 days.
export async function fetchForecast(coords: Coordinates): Promise<ForecastResult> {
  const result = await callOpenWeather(
    FORECAST_URL,
    { lat: String(coords.lat), lon: String(coords.lon) },
    isForecastResponse,
  )
  if (!result.ok) return result

  const offset = result.data.city.timezone
  return {
    ok: true,
    data: {
      timezoneOffset: offset,
      hourly: toHourly(result.data.list),
      daily: toDaily(result.data.list, offset),
    },
  }
}
