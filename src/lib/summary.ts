// The one sentence under the condition on the current-weather card
// (spec J5). Built from the real forecast with fixed rules, checked in
// this order; the first that applies wins. Rule 4 always applies, so
// there is always a sentence whenever the forecast is there (live review
// fix 2). The wording is from BULGARIAN-COPY.md ("Табло v2", "Изречения").
//
// 1. Rain or snow in the next 24 hours (a 3-hour slot with at least a 30%
//    chance of precipitation; snow if its icon is snow, otherwise rain).
//    Whichever comes FIRST decides the word:
//    "Дъжд около 15:00, до 80% вероятност." or
//    "Сняг около 03:00, до 60% вероятност." A 00:00 slot says
//    "около полунощ", and is named after the evening before it: midnight
//    tonight is "Дъжд около полунощ", not "Дъжд утре около полунощ".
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
// 4. Otherwise (some chance, but no slot ahead reaching 30%):
//    "Без значими валежи през следващите 24 часа." True by rule 1: every
//    slot still ahead is under 30%.

import type { CurrentWeather, HourlyBlock } from "@/types/weather"
import { aroundTime, cityToday, weekdayName, withMinus } from "./format"

const RAIN_FROM = 0.3
const DRY_BELOW = 0.1
// Snow is OpenWeatherMap icon group 13; any other wet slot counts as rain.
const SNOW_GROUP = "13"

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
  const wet = next24h.filter((slot) => slot.time > after && slot.pop >= RAIN_FROM)
  const snowy = wet.filter((slot) => slot.icon.startsWith(SNOW_GROUP))
  const rainy = wet.filter((slot) => !slot.icon.startsWith(SNOW_GROUP))
  // Whichever starts first; on a tie, rain (the more common case).
  const snowFirst = snowy.length > 0 && (rainy.length === 0 || snowy[0].time < rainy[0].time)
  const slots = snowFirst ? snowy : rainy
  if (slots.length > 0) {
    const highest = Math.max(...slots.map((slot) => slot.pop))
    const word = snowFirst ? "Сняг" : "Дъжд"
    const at = aroundTime(slots[0].time, timezoneOffset)
    // Midnight belongs to the evening before it (one second earlier).
    const dayOf = at === "около полунощ" ? slots[0].time - 1 : slots[0].time
    return `${word} ${dayWords(dayOf, timezoneOffset, nowMs)}${at}, до ${Math.round(highest * 100)}% вероятност.`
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
  return "Без значими валежи през следващите 24 часа."
}
