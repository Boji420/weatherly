import { NextResponse, type NextRequest } from "next/server"
import type { ApiErrorBody, ApiErrorCode } from "@/lib/errors"
import { fetchAirQuality } from "@/lib/openweather"

// Air quality now + the hourly forecast for about 4 days (Part J0).
// Runs only on the server. The OpenWeatherMap calls themselves (key,
// 10-minute cache, freshness guard, error mapping, the free
// /data/2.5/air_pollution endpoints) live in src/lib/openweather.ts.
// This route only checks the input and turns the result into a response.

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

// --- The handler -------------------------------------------------------------

export async function GET(request: NextRequest) {
  const coords = parseCoordinates(request.nextUrl.searchParams)
  if (!coords) {
    return errorResponse(400, "BAD_REQUEST", "Provide ?lat=NUM&lon=NUM")
  }

  const result = await fetchAirQuality(coords)
  if (!result.ok) {
    // OpenWeatherMap's 404 here means the coordinates, not a city name.
    const message = result.code === "CITY_NOT_FOUND" ? "Location not found" : result.message
    return errorResponse(result.status, result.code, message)
  }
  return NextResponse.json(result.data)
}
