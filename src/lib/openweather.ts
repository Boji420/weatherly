// Current weather from OpenWeatherMap, for SERVER code only.
//
// Two places need it:
// - the /api/weather route (the dashboard asks it from the browser)
// - the landing page, which fetches Sofia on the server and sends the
//   finished HTML (build spec Part F, item 4)
// Both call this one function, so the key handling, the caching and the
// error mapping exist exactly once.
//
// "server-only" makes the build FAIL if a browser component ever imports
// this file. That is a second lock on the API key, on top of it having
// no NEXT_PUBLIC_ prefix.

import "server-only"
import type { ApiErrorCode } from "@/lib/errors"
import type { CurrentWeather, OpenWeatherCurrentResponse } from "@/types/weather"

const UPSTREAM_URL = "https://api.openweathermap.org/data/2.5/weather"
const CACHE_SECONDS = 600 // 10 minutes: protects the free quota

export type WeatherLocation = { city: string } | { lat: number; lon: number }

// Either the weather, or a deliberate error: an HTTP status for our own
// response plus a stable code. Never the upstream's raw error.
export type CurrentWeatherResult =
  | { ok: true; data: CurrentWeather }
  | { ok: false; status: number; code: ApiErrorCode; message: string }

function fail(status: number, code: ApiErrorCode, message: string): CurrentWeatherResult {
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
  }
}

export async function fetchCurrentWeather(
  location: WeatherLocation,
): Promise<CurrentWeatherResult> {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    // Logs the fact, never the value.
    console.error("[openweather] OPENWEATHER_API_KEY is not set")
    return fail(500, "MISCONFIGURED", "Server is misconfigured")
  }

  // URLSearchParams encodes special characters, so "São Paulo" or
  // "Велико Търново" reach the API intact.
  const url = new URL(UPSTREAM_URL)
  if ("city" in location) {
    url.searchParams.set("q", location.city)
  } else {
    url.searchParams.set("lat", String(location.lat))
    url.searchParams.set("lon", String(location.lon))
  }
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
  if (!isCurrentResponse(data)) {
    console.error("[openweather] OpenWeatherMap response had an unexpected shape")
    return fail(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  return { ok: true, data: toCurrentWeather(data) }
}
