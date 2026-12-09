import { NextResponse, type NextRequest } from "next/server"
import type { ApiErrorBody, ApiErrorCode } from "@/lib/errors"
import { fetchCurrentWeather, type WeatherLocation } from "@/lib/openweather"

// This file runs only on the server. The OpenWeatherMap call itself (key,
// caching, error mapping) lives in src/lib/openweather.ts, shared with the
// landing page. This route only checks the input and turns the result
// into an HTTP response.

// Error codes and their Bulgarian texts live in src/lib/errors.ts.
function errorResponse(status: number, code: ApiErrorCode, message: string) {
  const body: ApiErrorBody = { code, message }
  return NextResponse.json(body, { status })
}

// --- Input -----------------------------------------------------------------

// Turns the query string into a validated location, or null if unusable.
function parseLocation(params: URLSearchParams): WeatherLocation | null {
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

  const result = await fetchCurrentWeather(location)
  if (!result.ok) {
    return errorResponse(result.status, result.code, result.message)
  }
  return NextResponse.json(result.data)
}
