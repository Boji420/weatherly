import { NextResponse, type NextRequest } from "next/server"
import type {
  ForecastResponse,
  OpenWeatherForecastResponse,
} from "@/types/weather"
import type { ApiErrorBody, ApiErrorCode } from "@/lib/errors"
import { toDaily, toHourly } from "@/lib/forecast"

// 5-day / 3-hour forecast. Runs only on the server; the key stays here.
// The free plan's /data/2.5/forecast is used on purpose: /data/3.0/onecall
// needs a payment card, which the brief forbids.

const UPSTREAM_URL = "https://api.openweathermap.org/data/2.5/forecast"
const CACHE_SECONDS = 600 // 10 minutes: protects the free quota

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  const body: ApiErrorBody = { code, message }
  return NextResponse.json(body, { status })
}

// --- Input -----------------------------------------------------------------

function parseCoordinates(
  params: URLSearchParams,
): { lat: number; lon: number } | null {
  const latRaw = params.get("lat")
  const lonRaw = params.get("lon")
  // Number("") is 0, a real place in the Atlantic, so reject empty first.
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

// --- The handler -------------------------------------------------------------

export async function GET(request: NextRequest) {
  const coords = parseCoordinates(request.nextUrl.searchParams)
  if (!coords) {
    return errorResponse(400, "BAD_REQUEST", "Provide ?lat=NUM&lon=NUM")
  }

  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    console.error("[api/forecast] OPENWEATHER_API_KEY is not set")
    return errorResponse(500, "MISCONFIGURED", "Server is misconfigured")
  }

  const url = new URL(UPSTREAM_URL)
  url.searchParams.set("lat", String(coords.lat))
  url.searchParams.set("lon", String(coords.lon))
  url.searchParams.set("units", "metric")
  url.searchParams.set("lang", "bg")
  url.searchParams.set("appid", apiKey)

  let upstream: Response
  try {
    upstream = await fetch(url, { next: { revalidate: CACHE_SECONDS } })
  } catch {
    console.error("[api/forecast] Could not reach OpenWeatherMap")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  if (upstream.status === 401) {
    console.error("[api/forecast] OpenWeatherMap rejected the API key (401)")
    return errorResponse(500, "MISCONFIGURED", "Server is misconfigured")
  }
  if (upstream.status === 404) {
    return errorResponse(404, "CITY_NOT_FOUND", "Location not found")
  }
  if (!upstream.ok) {
    console.error(`[api/forecast] OpenWeatherMap returned ${upstream.status}`)
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  let data: unknown
  try {
    data = await upstream.json()
  } catch {
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }
  if (!isForecastResponse(data)) {
    console.error("[api/forecast] OpenWeatherMap response had an unexpected shape")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Weather service unavailable")
  }

  const offset = data.city.timezone
  const body: ForecastResponse = {
    timezoneOffset: offset,
    hourly: toHourly(data.list),
    daily: toDaily(data.list, offset),
  }
  return NextResponse.json(body)
}
