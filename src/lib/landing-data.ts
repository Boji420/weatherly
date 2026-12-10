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
import { fetchCurrentWeather, fetchForecast, type Coordinates } from "@/lib/openweather"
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

// All cities at the same time. A city whose request fails is simply left
// out (Part F, item 4): the strip shows fewer cities, never a broken one.
export async function fetchCitiesWeather(cities: NamedCity[]): Promise<CityWeather[]> {
  const results = await Promise.all(
    cities.map((city) => fetchCurrentWeather({ lat: city.lat, lon: city.lon })),
  )
  return results.flatMap((result, index) => {
    const city = cities[index]
    return result.ok && city ? [{ name: city.name, weather: result.data }] : []
  })
}

// The forecasts for the same 12 cities: today's high/low on the sky wall
// (G2) and the 3-day table in the orbit card (G1, four of these cities).
// Same cache rules as above; Sofia's is the same request as the hero's.
// A city whose forecast fails is simply missing from the result.
export async function fetchCitiesForecast(cities: NamedCity[]): Promise<Record<string, ForecastResponse>> {
  const results = await Promise.all(
    cities.map((city) => fetchForecast({ lat: city.lat, lon: city.lon })),
  )
  const byName: Record<string, ForecastResponse> = {}
  results.forEach((result, index) => {
    const city = cities[index]
    if (result.ok && city) byName[city.name] = result.data
  })
  return byName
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
