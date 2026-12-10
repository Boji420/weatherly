// OpenWeatherMap, for SERVER code only: current weather, the 5-day
// forecast and air quality (now + hourly forecast).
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
  AirQuality,
  AqiLevel,
  CurrentWeather,
  OpenWeatherAirItem,
  OpenWeatherAirResponse,
  ForecastResponse,
  OpenWeatherCurrentResponse,
  OpenWeatherForecastResponse,
} from "@/types/weather"

// Only the free endpoints. /data/3.0/onecall needs a payment card, which
// the brief forbids.
const CURRENT_URL = "https://api.openweathermap.org/data/2.5/weather"
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast"
// Air quality, also free (checked on Day 5 with our key: both return 200).
const AIR_URL = "https://api.openweathermap.org/data/2.5/air_pollution"
const AIR_FORECAST_URL = "https://api.openweathermap.org/data/2.5/air_pollution/forecast"
const CACHE_SECONDS = 600 // 10 minutes: protects the free quota

export type WeatherLocation = { city: string } | { lat: number; lon: number }

// Either the weather, or a deliberate error: an HTTP status for our own
// response plus a stable code. Never the upstream's raw error.
export type Coordinates = { lat: number; lon: number }

export type Failure = { ok: false; status: number; code: ApiErrorCode; message: string }
export type Result<T> = { ok: true; data: T } | Failure

export type CurrentWeatherResult = Result<CurrentWeather>
export type ForecastResult = Result<ForecastResponse>
export type AirQualityResult = Result<AirQuality>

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
    windDeg: numberOrNull(raw.wind.deg),
    windGustMs: numberOrNull(raw.wind.gust),
    cloudsPct: numberOrNull(raw.clouds?.all),
  }
}

// Air quality: every reading needs an index of 1-5 and the four
// pollutants we show.
function isAqiLevel(value: unknown): value is AqiLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

function isAirItem(raw: unknown): raw is OpenWeatherAirItem {
  if (typeof raw !== "object" || raw === null) return false
  const item = raw as Record<string, unknown>
  const main = item.main as Record<string, unknown> | undefined
  const parts = item.components as Record<string, unknown> | undefined
  return (
    typeof item.dt === "number" &&
    isAqiLevel(main?.aqi) &&
    typeof parts?.pm2_5 === "number" &&
    typeof parts?.pm10 === "number" &&
    typeof parts?.o3 === "number" &&
    typeof parts?.no2 === "number"
  )
}

function isAirResponse(data: unknown): data is OpenWeatherAirResponse {
  if (typeof data !== "object" || data === null) return false
  const list = (data as Record<string, unknown>).list
  return Array.isArray(list) && list.length > 0 && list.every(isAirItem)
}

// The response was only checked for the fields we cannot do without.
// These extra ones are checked here, one by one: anything that is not a
// real number becomes null and the tile shows "—" instead of breaking.
function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

// --- Freshness guard (CLAUDE.md, decided Day 5) -------------------------------
//
// The 10-minute cache (`revalidate: 600`) is "stale-while-revalidate": once
// an answer has expired, Next.js still hands out the OLD copy one more
// time and fetches a new one in the background for the NEXT visitor.
// After a quiet spell that old copy can be days old (seen on Day 5: a
// Plovdiv reading from 7 December served on the 10th).
//
// So every answer is checked by looking at the weather data itself, not
// at the cache: if it is too old, it is thrown away and fetched again
// straight from OpenWeatherMap (cache: "no-store"), in the same request.
// The visitor never sees the old copy.

const MAX_READING_AGE_S = 60 * 60 // current weather: observed within 60 min
const MAX_FORECAST_LAG_S = 3 * 60 * 60 // forecast: first slot at most 3 h ago

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000)
}

function isFreshCurrent(raw: OpenWeatherCurrentResponse): boolean {
  return nowSeconds() - raw.dt <= MAX_READING_AGE_S
}

function isFreshForecast(raw: OpenWeatherForecastResponse): boolean {
  const first = raw.list[0]
  return first !== undefined && nowSeconds() - first.dt <= MAX_FORECAST_LAG_S
}

// Air quality follows the same two rules: the current reading within 60
// minutes, the forecast's first hour at most 3 hours ago.
function isFreshAir(raw: OpenWeatherAirResponse): boolean {
  const first = raw.list[0]
  return first !== undefined && nowSeconds() - first.dt <= MAX_READING_AGE_S
}
function isFreshAirForecast(raw: OpenWeatherAirResponse): boolean {
  const first = raw.list[0]
  return first !== undefined && nowSeconds() - first.dt <= MAX_FORECAST_LAG_S
}

// The one place that talks to OpenWeatherMap. It adds the key, units and
// Bulgarian language, caches for 10 minutes, and turns every failure into
// one of our own error codes. `isValid` checks the response really has
// the shape we rely on before anything reads it; `isFresh` is the
// freshness guard above.
async function callOpenWeather<Raw>(
  endpoint: string,
  params: Record<string, string>,
  isValid: (data: unknown) => data is Raw,
  isFresh: (data: Raw) => boolean,
): Promise<Result<Raw>> {
  const cached = await requestOnce(endpoint, params, isValid, { next: { revalidate: CACHE_SECONDS } })
  if (!cached.ok || isFresh(cached.data)) return cached

  // Too old: ask OpenWeatherMap directly, skipping the cache. (No URL in
  // the log: it contains the API key.)
  console.info("[openweather] cached answer was too old, fetching a fresh one")
  // If this fails, its error is returned: an honest "service unavailable"
  // (each section shows "Опитайте отново"), never old weather shown as now.
  return requestOnce(endpoint, params, isValid, { cache: "no-store" })
}

// One request to OpenWeatherMap, with the caching given in `init`.
async function requestOnce<Raw>(
  endpoint: string,
  params: Record<string, string>,
  isValid: (data: unknown) => data is Raw,
  init: RequestInit,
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
    upstream = await fetch(url, init)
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

  const result = await callOpenWeather(CURRENT_URL, params, isCurrentResponse, isFreshCurrent)
  return result.ok ? { ok: true, data: toCurrentWeather(result.data) } : result
}

// 40 readings, one every 3 hours, turned into the next 24 hours and 5 days.
export async function fetchForecast(coords: Coordinates): Promise<ForecastResult> {
  const result = await callOpenWeather(
    FORECAST_URL,
    { lat: String(coords.lat), lon: String(coords.lon) },
    isForecastResponse,
    isFreshForecast,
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

// Air quality now plus the hourly forecast (about 4 days), asked for at
// the same time. If either fails, the whole answer fails: the card shows
// its own error and the rest of the dashboard carries on.
export async function fetchAirQuality(coords: Coordinates): Promise<AirQualityResult> {
  const params = { lat: String(coords.lat), lon: String(coords.lon) }
  const [now, ahead] = await Promise.all([
    callOpenWeather(AIR_URL, params, isAirResponse, isFreshAir),
    callOpenWeather(AIR_FORECAST_URL, params, isAirResponse, isFreshAirForecast),
  ])
  if (!now.ok) return now
  if (!ahead.ok) return ahead

  // isAirResponse checked the list is not empty.
  const reading = now.data.list[0]!
  return {
    ok: true,
    data: {
      aqi: reading.main.aqi as AqiLevel,
      pm2_5: reading.components.pm2_5,
      pm10: reading.components.pm10,
      o3: reading.components.o3,
      no2: reading.components.no2,
      observedAt: reading.dt,
      forecast: ahead.data.list.map((item) => ({ time: item.dt, aqi: item.main.aqi as AqiLevel, pm2_5: item.components.pm2_5 })),
    },
  }
}
