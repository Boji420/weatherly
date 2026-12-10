import { NextResponse, type NextRequest } from "next/server"
import type { CitySearchResult, OpenMeteoGeocodeItem } from "@/types/weather"
import type { ApiErrorBody, ApiErrorCode } from "@/lib/errors"

// City search, backed by Open-Meteo's free geocoding API (decided Day 3).
// OpenWeatherMap's geocoder only matches whole names, so "Plov" never found
// Plovdiv; Open-Meteo matches the start of a name. All weather data still
// comes from OpenWeatherMap. Open-Meteo needs no key, but going through our
// own route still gives us caching, one response shape, and error mapping.

const UPSTREAM_URL = "https://geocoding-api.open-meteo.com/v1/search"
const MAX_RESULTS = 5
// We ask for more than we show, because filtering out non-towns (below)
// would otherwise often leave only one or two rows.
const UPSTREAM_COUNT = 20
const MAX_QUERY_LENGTH = 100
// Cities do not move, so a search can be reused for a day.
const CACHE_SECONDS = 60 * 60 * 24

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  const body: ApiErrorBody = { code, message }
  return NextResponse.json(body, { status })
}

// --- Upstream response check -----------------------------------------------

function isGeocodeItem(value: unknown): value is OpenMeteoGeocodeItem {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.name === "string" &&
    typeof v.latitude === "number" &&
    typeof v.longitude === "number"
  )
}

// Open-Meteo returns every kind of named place: peaks, airports, dams.
// Weather is for where people live, so keep populated places only. Their
// GeoNames codes all start with "PPL" (village, town, regional centre,
// capital). An item without a code is dropped too: we cannot tell what it is.
function isPopulatedPlace(item: OpenMeteoGeocodeItem): boolean {
  return item.feature_code?.startsWith("PPL") ?? false
}

// Translates Open-Meteo's shape into ours. The rest of the app never knows
// which service found the city.
function toSearchResult(raw: OpenMeteoGeocodeItem): CitySearchResult {
  return {
    name: raw.name,
    country: raw.country_code ?? "",
    ...(raw.admin1 ? { state: raw.admin1 } : {}),
    lat: raw.latitude,
    lon: raw.longitude,
  }
}

// The same place can be listed twice with slightly different coordinates.
// Identical rows in the dropdown look broken, so keep only the first one.
function removeDuplicates(results: CitySearchResult[]): CitySearchResult[] {
  const seen = new Set<string>()
  return results.filter((r) => {
    const key = `${r.name}|${r.state ?? ""}|${r.country}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// --- The handler -------------------------------------------------------------

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? ""

  // An empty box is not a mistake, it just has nothing to find. Nor are
  // one or two letters: Open-Meteo returns nothing for them, so the
  // upstream call is skipped (the search box shows a hint for these).
  if ([...query].length < 3) {
    return NextResponse.json([] satisfies CitySearchResult[])
  }
  if (query.length > MAX_QUERY_LENGTH) {
    return errorResponse(400, "BAD_REQUEST", "Query is too long")
  }

  const url = new URL(UPSTREAM_URL)
  url.searchParams.set("name", query)
  url.searchParams.set("count", String(UPSTREAM_COUNT))
  url.searchParams.set("language", "bg")

  let upstream: Response
  try {
    upstream = await fetch(url, { next: { revalidate: CACHE_SECONDS } })
  } catch {
    console.error("[api/geocode] Could not reach Open-Meteo")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Geocoding service unavailable")
  }

  if (!upstream.ok) {
    // Open-Meteo answers 400 with { error, reason } for bad input. Our own
    // checks above should prevent that, so any failure here is on their side
    // as far as the visitor is concerned.
    console.error(`[api/geocode] Open-Meteo returned ${upstream.status}`)
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Geocoding service unavailable")
  }

  let data: unknown
  try {
    data = await upstream.json()
  } catch {
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Geocoding service unavailable")
  }
  if (typeof data !== "object" || data === null) {
    console.error("[api/geocode] Open-Meteo response had an unexpected shape")
    return errorResponse(502, "UPSTREAM_UNAVAILABLE", "Geocoding service unavailable")
  }

  // No match: Open-Meteo leaves "results" out. That is a normal answer, an
  // empty list with status 200, which the search box shows as
  // "Няма намерени резултати".
  const raw = (data as Record<string, unknown>).results
  const items = Array.isArray(raw)
    ? raw.filter(isGeocodeItem).filter(isPopulatedPlace)
    : []
  const results = removeDuplicates(items.map(toSearchResult)).slice(0, MAX_RESULTS)
  return NextResponse.json(results)
}
