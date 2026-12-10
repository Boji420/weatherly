// The one sentence under the condition on the current-weather card
// (spec J5). Built from the real forecast with fixed rules, checked in
// this order; the first that applies wins. If none applies, there is no
// sentence: we never invent one. The wording is from BULGARIAN-COPY.md
// ("Табло v2", "Изречения").
//
// 1. Rain in the next 24 hours (a 3-hour slot of rain or thunder with at
//    least a 30% chance): "Дъжд около 15:00, до 80% вероятност."
//    The time is the first such slot still ahead (a slot that has already
//    started is skipped: "around 10:00" at 10:40 would read as the past),
//    in the city's own clock; the percentage is the highest chance among
//    those slots.
// 2. A clear night that will get colder before sunrise:
//    "Ясно тази нощ, температурата пада до -3°C."
// 3. Every slot in the next 24 hours under a 10% chance of rain or snow:
//    "Без валежи през следващите 24 часа."

import type { CurrentWeather, HourlyBlock } from "@/types/weather"

const RAIN_FROM = 0.3
const DRY_BELOW = 0.1
// Rain, showers and thunderstorms (OpenWeatherMap icon groups 09, 10, 11).
const RAIN_GROUPS = ["09", "10", "11"]

// "15:00" in the city's own clock.
function hhmm(unixSeconds: number, timezoneOffset: number): string {
  return new Date((unixSeconds + timezoneOffset) * 1000).toISOString().slice(11, 16)
}

export function forecastSentence(
  current: CurrentWeather,
  next24h: HourlyBlock[],
  timezoneOffset: number,
): string | null {
  if (next24h.length === 0) return null

  const rainy = next24h.filter(
    (slot) => slot.time > current.observedAt && RAIN_GROUPS.includes(slot.icon.slice(0, 2)) && slot.pop >= RAIN_FROM,
  )
  const firstRain = rainy[0]
  if (firstRain) {
    const highest = Math.max(...rainy.map((slot) => slot.pop))
    return `Дъжд около ${hhmm(firstRain.time, timezoneOffset)}, до ${Math.round(highest * 100)}% вероятност.`
  }

  if (current.icon === "01n") {
    // The slots before the next sunrise (sunrise from /weather is today's;
    // if it has passed, the next one is about a day later).
    const nextSunrise =
      current.sunrise === null
        ? null
        : current.sunrise > current.observedAt
          ? current.sunrise
          : current.sunrise + 86_400
    const tonight = nextSunrise === null ? [] : next24h.filter((slot) => slot.time < nextSunrise)
    if (tonight.length > 0) {
      const lowest = Math.round(Math.min(...tonight.map((slot) => slot.tempC)))
      if (lowest < Math.round(current.tempC)) return `Ясно тази нощ, температурата пада до ${lowest}°C.`
    }
  }

  if (next24h.every((slot) => slot.pop < DRY_BELOW)) return "Без валежи през следващите 24 часа."
  return null
}
