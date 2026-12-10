// The live weather the landing page shows besides Sofia: the cities in
// the marquee (spec B3) and, later, the three city cards (B8).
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
import { fetchCurrentWeather, type Coordinates } from "@/lib/openweather"
import type { CurrentWeather } from "@/types/weather"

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

// The three live city cards (spec B8): one warm, one far east, one cold
// north, so the three skies differ. Tokyo's coordinates match the
// marquee's, so it is the same cached request.
export const CARD_CITIES: NamedCity[] = [
  { name: "Атина", lat: 37.9838, lon: 23.7275 },
  { name: "Токио", lat: 35.6762, lon: 139.6503 },
  { name: "Осло", lat: 59.9139, lon: 10.7522 },
]
