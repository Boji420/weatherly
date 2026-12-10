// The live weather the landing page shows besides Sofia: the 12 cities
// of the marquee (spec B3). The same 12 fill the sky wall (G2) and the
// globe's markers (H1); four of them are the orbit card's tabs (G1).
//
// SERVER ONLY (build spec Part F, item 4): the landing page fetches all
// of this once, on the server, and passes it down. Every request goes
// through callOpenWeather, which caches it for 10 minutes and shares it
// between all visitors. So however many people open the page, it costs
// at most one request per city every 10 minutes.
//
// Cities are given by coordinates with our own Bulgarian names: the
// coordinates remove any doubt about WHICH Paris, and our own names
// mean the strip reads exactly as written in the spec, whatever name
// OpenWeatherMap's lang=bg would return.

import "server-only"
import { cache } from "react"
import { fetchAirQuality, fetchCurrentWeather, fetchForecast, type Coordinates, type Result } from "@/lib/openweather"
import { cityToday } from "@/lib/format"
import type { CurrentWeather, ForecastResponse } from "@/types/weather"

export type NamedCity = Coordinates & { name: string }

export type CityWeather = { name: string; weather: CurrentWeather }

// Sofia's coordinates are the same as the hero's, so its marquee request
// is the same URL and is served from the same cache entry.
export const SOFIA: NamedCity = { name: "София", lat: 42.6977, lon: 23.3219 }

export const MARQUEE_CITIES: NamedCity[] = [
  SOFIA,
  { name: "Пловдив", lat: 42.1354, lon: 24.7453 },
  { name: "Варна", lat: 43.2141, lon: 27.9147 },
  { name: "Лондон", lat: 51.5074, lon: -0.1278 },
  { name: "Париж", lat: 48.8566, lon: 2.3522 },
  { name: "Ню Йорк", lat: 40.7128, lon: -74.006 },
  { name: "Токио", lat: 35.6762, lon: 139.6503 },
  { name: "Дубай", lat: 25.2048, lon: 55.2708 },
  { name: "Сидни", lat: -33.8688, lon: 151.2093 },
  { name: "Рейкявик", lat: 64.1466, lon: -21.9426 },
  { name: "Кейптаун", lat: -33.9249, lon: 18.4241 },
  { name: "Сао Пауло", lat: -23.5505, lon: -46.6333 },
]

// How long one city may take. A city that hasn't answered by then is
// left out, so one slow city can never hold up the whole page.
const CITY_TIMEOUT_MS = 4_000

// One city's request, or null if it took longer than CITY_TIMEOUT_MS.
// (The request itself carries on in the background and fills the cache
// for the next visitor; we just stop waiting for it.)
export async function withinTimeLimit<T>(work: Promise<T>, label: string): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`[landing] ${label} took over ${CITY_TIMEOUT_MS} ms, left out`)
      resolve(null)
    }, CITY_TIMEOUT_MS)
  })
  try {
    return await Promise.race([work, timeout])
  } finally {
    clearTimeout(timer)
  }
}

// Runs one request per city, all at the same time, and keeps only the
// ones that worked. Promise.allSettled (not Promise.all) waits for every
// city and never throws: a city whose request fails, throws or times out
// is simply left out (Part F, item 4). Its marquee entry, wall card,
// globe marker or orbit tab disappears; the page itself still renders.
async function forEachCity<T>(
  cities: NamedCity[],
  kind: string,
  request: (city: NamedCity) => Promise<Result<T>>,
): Promise<{ city: NamedCity; data: T }[]> {
  const settled = await Promise.allSettled(
    cities.map((city) => withinTimeLimit(request(city), `${city.name} ${kind}`)),
  )
  return settled.flatMap((outcome, index) => {
    const city = cities[index]
    if (!city) return []
    if (outcome.status === "rejected") {
      console.warn(`[landing] ${city.name} ${kind} failed, left out`)
      return []
    }
    return outcome.value?.ok ? [{ city, data: outcome.value.data }] : []
  })
}

// The current weather of every city.
export async function fetchCitiesWeather(cities: NamedCity[]): Promise<CityWeather[]> {
  const found = await forEachCity(cities, "weather", (city) =>
    fetchCurrentWeather({ lat: city.lat, lon: city.lon }),
  )
  return found.map(({ city, data }) => ({ name: city.name, weather: data }))
}

// The forecasts for the same 12 cities: today's high/low on the sky wall
// (G2) and the 3-day table in the orbit card (G1, four of these cities).
// Same cache rules as above; Sofia's is the same request as the hero's.
export async function fetchCitiesForecast(cities: NamedCity[]): Promise<Record<string, ForecastResponse>> {
  const found = await forEachCity(cities, "forecast", (city) => fetchForecast({ lat: city.lat, lon: city.lon }))
  return Object.fromEntries(found.map(({ city, data }) => [city.name, data]))
}

// Today's high and low in the city's own calendar, widened by the
// reading right now (the same rule as the dashboard): the forecast's
// range starts at the next 3-hour slot, so a warmer "now" would otherwise
// sit outside its own day's range. null when the forecast is missing.
export function todayRange(
  weather: CurrentWeather,
  forecast: ForecastResponse | undefined,
): { highC: number; lowC: number } | null {
  const today = forecast?.daily.find((day) => day.date === cityToday(weather.timezoneOffset))
  if (!today) return null
  return { highC: Math.max(weather.tempC, today.maxC), lowC: Math.min(weather.tempC, today.minC) }
}

// --- What the landing page loads -------------------------------------------
// Each section that shows weather asks for it itself (landing-streams.tsx)
// and is streamed in when it arrives. React's cache() makes each of these
// run ONCE per page view, however many sections ask: the hero and the
// final CTA share one Sofia request, the five 12-city sections share one
// set of city requests.

// Sofia's reading and forecast, each with the 4 s limit. null = failed or
// too slow: the parts that need it are left out, never shown with a
// made-up number.
export const loadSofia = cache(async () => {
  const [current, forecast] = await Promise.allSettled([
    withinTimeLimit(fetchCurrentWeather(SOFIA), "София weather"),
    withinTimeLimit(fetchForecast(SOFIA), "София forecast"),
  ])
  return {
    current: current.status === "fulfilled" && current.value?.ok ? current.value.data : null,
    forecast: forecast.status === "fulfilled" && forecast.value?.ok ? forecast.value.data : null,
  }
})

// Sofia's air quality, for the "Любими" panel (spec K). Same 4 s limit
// and cache as everything else; null = failed or too slow, and the panel
// then simply leaves that tile's card out.
export const loadSofiaAir = cache(async () => {
  try {
    const result = await withinTimeLimit(fetchAirQuality(SOFIA), "София air")
    return result?.ok ? result.data : null
  } catch {
    return null
  }
})

// The 12 marquee cities: current weather and forecasts.
export const loadCities = cache(async () => {
  const [cities, forecasts] = await Promise.all([
    fetchCitiesWeather(MARQUEE_CITIES),
    fetchCitiesForecast(MARQUEE_CITIES),
  ])
  return { cities, forecasts }
})
