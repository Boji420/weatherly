import { NextResponse, type NextRequest } from "next/server"
import type {
  CurrentWeather,
  OpenWeatherCurrentResponse,
} from "@/types/weather"
import type { ApiErrorBody, ApiErrorCode } from "@/lib/errors"

// This file runs only on the server. The API key is read here and nowhere
// else, so it never reaches the browser.

const UPSTREAM_URL = "https://api.openweathermap.org/data/2.5/weather"
const CACHE_SECONDS = 600 // 10 minutes: protects the free quota

// Error codes and their Bulgarian texts live in src/lib/errors.ts.
function errorResponse(status: number, code: ApiErrorCode, message: string) {
  const body: ApiErrorBody = { code, message }
  return NextResponse.json(body, { status })
}

// --- Input -----------------------------------------------------------------

type Location = { city: string } | { lat: number; lon: number }

// Turns the query string into a validated location, or null if unusable.
function parseLocation(params: URLSearchParams): Location | null {
  const city = params.get("city")?.trim()
  if (city && city.length <= 100) return { city }

  const latRaw = params.get("lat")
  const lonRaw = params.get("lon")
  // Check for empty strings first: Number("") is 0, which would silently
  // become a real coordinate in the Atlantic Ocean.
  if (!latRaw || !lonRaw) return null

  const lat = Number(latRaw)
  const lon = Number(lonRaw)
  const valid =
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 &&
    lon >= -180 && lon <= 180
  return valid ? { lat, lon } : null
}

// --- Upstream response check -----------------------------------------------

// response.json() gives back data TypeScript knows nothing about. Instead of
// just trusting it, we check the fields we rely on actually exist.
function isCurrentResponse(data: unknown): data is OpenWeatherCurrentResponse {
  if (typeof data !== "object" || data === null) return false
  const d = data as Record<string, unknown>
  const main = d.main as Record<string, unknown> | undefined
  return (
    typeof d.name === "string" &&
    typeof d.dt === "number" &&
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
  }
}

// --- The handler -------------------------------------------------------------

export async function GET(request: NextRequest) {
  const location = parseLocation(request.nextUrl.searchParams)
  if (!location) {
    return errorResponse(
      400,
      "BAD_REQUEST",
      "Provide ?city=NAME or ?lat=NUM&lon=NUM",
    )
  }

  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    // Logs the fact, never the value.
    console.error("[api/weather] OPENWEATHER_API_KEY is not set")
    return errorResponse(500, "MISCONFIGURED", "Server is misconfigured")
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
    console.error("[api/weather] Could not reach OpenWeatherMap")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  if (upstream.status === 401) {
    console.error("[api/weather] OpenWeatherMap rejected the API key (401)")
    return errorResponse(500, "MISCONFIGURED", "Server is misconfigured")
  }
  if (upstream.status === 404) {
    return errorResponse(404, "CITY_NOT_FOUND", "City not found")
  }
  if (!upstream.ok) {
    console.error(`[api/weather] OpenWeatherMap returned ${upstream.status}`)
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  let data: unknown
  try {
    data = await upstream.json()
  } catch {
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }
  if (!isCurrentResponse(data)) {
    console.error("[api/weather] OpenWeatherMap response had an unexpected shape")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  return NextResponse.json(toCurrentWeather(data))
}
