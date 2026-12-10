// The one sentence under the condition on the current-weather card
// (spec J5). Built from the real forecast with fixed rules, checked in
// this order; the first that applies wins. If none applies, there is no
// sentence: we never invent one. The wording is from BULGARIAN-COPY.md
// ("Табло v2", "Изречения").
//
// 1. Rain or snow in the next 24 hours (a 3-hour slot of rain, thunder or
//    snow with at least a 30% chance). Whichever comes FIRST decides the
//    word: "Дъжд около 15:00, до 80% вероятност." or
//    "Сняг около 03:00, до 60% вероятност."
//    The time is the first such slot still ahead (a slot that has already
//    started is skipped: "around 10:00" at 10:40 would read as the past),
//    in the city's own clock; the percentage is the highest chance among
//    the slots of that same kind. When that slot is not today (in the
//    city's calendar), the day is named: "Дъжд утре около 20:00, ..." or
//    "Сняг в събота около ...", so a time never reads as already past.
// 2. A clear night that will get colder before sunrise:
//    "Ясно тази нощ, температурата пада до -3°C."
// 3. Every slot in the next 24 hours under a 10% chance of rain or snow:
//    "Без валежи през следващите 24 часа."

import type { CurrentWeather, HourlyBlock } from "@/types/weather"
import { cityToday, weekdayName, withMinus } from "./format"

const RAIN_FROM = 0.3
const DRY_BELOW = 0.1
// Rain, showers and thunderstorms (OpenWeatherMap icon groups 09, 10, 11);
// snow is group 13.
const RAIN_GROUPS = ["09", "10", "11"]
const SNOW_GROUPS = ["13"]

// "15:00" in the city's own clock.
function hhmm(unixSeconds: number, timezoneOffset: number): string {
  return new Date((unixSeconds + timezoneOffset) * 1000).toISOString().slice(11, 16)
}

// "" for today, "утре " for tomorrow, otherwise "в събота " (weekday from
// Intl; "във" before a word starting with в or ф: "във вторник"). Dates
// are the city's own calendar dates.
function dayWords(unixSeconds: number, timezoneOffset: number, nowMs: number): string {
  const today = cityToday(timezoneOffset, nowMs)
  const day = cityToday(timezoneOffset, unixSeconds * 1000)
  if (day === today) return ""
  if (day === cityToday(timezoneOffset, nowMs + 86_400_000)) return "утре "
  const name = weekdayName(day)
  return `${/^[вф]/i.test(name) ? "във" : "в"} ${name} `
}

export function forecastSentence(
  current: CurrentWeather,
  next24h: HourlyBlock[],
  timezoneOffset: number,
  nowMs: number = Date.now(),
): string | null {
  if (next24h.length === 0) return null

  // "Ahead" means after now AND after the observation (which can be up to
  // an hour old).
  const after = Math.max(current.observedAt, Math.floor(nowMs / 1000))
  const wet = (groups: string[]) =>
    next24h.filter((slot) => slot.time > after && groups.includes(slot.icon.slice(0, 2)) && slot.pop >= RAIN_FROM)
  const rainy = wet(RAIN_GROUPS)
  const snowy = wet(SNOW_GROUPS)
  // Whichever starts first; on a tie, rain (the more common case).
  const snowFirst = snowy.length > 0 && (rainy.length === 0 || snowy[0].time < rainy[0].time)
  const slots = snowFirst ? snowy : rainy
  if (slots.length > 0) {
    const highest = Math.max(...slots.map((slot) => slot.pop))
    const word = snowFirst ? "Сняг" : "Дъжд"
    return `${word} ${dayWords(slots[0].time, timezoneOffset, nowMs)}около ${hhmm(slots[0].time, timezoneOffset)}, до ${Math.round(highest * 100)}% вероятност.`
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
      if (lowest < Math.round(current.tempC)) return `Ясно тази нощ, температурата пада до ${withMinus(String(lowest))}°C.`
    }
  }

  if (next24h.every((slot) => slot.pop < DRY_BELOW)) return "Без валежи през следващите 24 часа."
  return null
}
