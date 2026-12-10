// How numbers, times and dates are written on screen. One place, so the
// card, the hourly strip and the 5-day list always agree.
//
// Timezones: OpenWeatherMap gives a city's timezone only as an offset in
// seconds (e.g. 7200), not a name like "Europe/Sofia". So we add the offset
// to the timestamp ourselves and then ask Intl.DateTimeFormat to format the
// result as UTC. The clock it prints is the city's wall clock, whatever
// timezone the visitor's own computer is in. Weekday and month names still
// come from Intl ('bg-BG'), never from a hand-written list.

const oneDecimal = new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 1 })

const timeFormat = new Intl.DateTimeFormat("bg-BG", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
})
const weekdayFormat = new Intl.DateTimeFormat("bg-BG", { weekday: "long", timeZone: "UTC" })
const shortDateFormat = new Intl.DateTimeFormat("bg-BG", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

// A real minus sign (U+2212) instead of the hyphen JavaScript and Intl
// write: "−3°", the typographic form, as wide as a digit.
export function withMinus(text: string): string {
  return text.replace("-", "−")
}

// "12°": no space before the degree sign, per BULGARIAN-COPY.md.
// Math.round(-0.3) is -0, which prints as "0": no "−0°".
export function degrees(celsius: number): string {
  return withMinus(`${Math.round(celsius)}°`)
}

// "3,4°": one decimal, Bulgarian decimal comma (build spec Part F, item 8).
// signDisplay "negative": a reading like -0.04 shows "0,0°", not "-0,0°".
const temperatureOneDecimal = new Intl.NumberFormat("bg-BG", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "negative",
})
export function degreesOneDecimal(celsius: number): string {
  return withMinus(`${temperatureOneDecimal.format(celsius)}°`)
}

// "8,2 м/с": Bulgarian decimal comma.
export function windSpeed(metresPerSecond: number): string {
  return `${oneDecimal.format(metresPerSecond)} м/с`
}

// Just the number, for layouts that set the unit smaller: 3.2 -> "3,2"
export function windSpeedNumber(metresPerSecond: number): string {
  return oneDecimal.format(metresPerSecond)
}

// 0.27 -> "27%"
export function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}

// "14:00 ч." in the city's local time.
export function cityTime(unixSeconds: number, timezoneOffset: number): string {
  return timeFormat.format(new Date((unixSeconds + timezoneOffset) * 1000))
}

// The city's local calendar date right now, "YYYY-MM-DD".
export function cityToday(timezoneOffset: number, nowMs: number = Date.now()): string {
  return new Date(nowMs + timezoneOffset * 1000).toISOString().slice(0, 10)
}

// "2026-12-10" is already a local date (see lib/forecast.ts), so it is read
// as midnight UTC and formatted as UTC: no second shift.
function fromDateKey(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00Z`)
}

const weekdayShortFormat = new Intl.DateTimeFormat("bg-BG", { weekday: "short", timeZone: "UTC" })
const hourOnlyFormat = new Intl.DateTimeFormat("bg-BG", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
})

// "пт": short weekday, from Intl (never a hand-written list).
export function weekdayShort(dateKey: string): string {
  return weekdayShortFormat.format(fromDateKey(dateKey))
}

// "20:00" in the city's local time: hour and minute only, built from
// Intl's parts so no "ч." or other suffix can slip in.
const clockFormat = new Intl.DateTimeFormat("bg-BG", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
})
export function cityClock(unixSeconds: number, timezoneOffset: number): string {
  const parts = clockFormat.formatToParts(new Date((unixSeconds + timezoneOffset) * 1000))
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  return `${part("hour")}:${part("minute")}`
}

// "14": just the hour, in the city's local time (for compact strips).
// formatToParts picks the number alone, without the "ч." Intl adds.
export function cityHour(unixSeconds: number, timezoneOffset: number): string {
  const parts = hourOnlyFormat.formatToParts(new Date((unixSeconds + timezoneOffset) * 1000))
  return parts.find((part) => part.type === "hour")?.value ?? ""
}

// "четвъртък"
export function weekdayName(dateKey: string): string {
  return weekdayFormat.format(fromDateKey(dateKey))
}

// Short date, e.g. "10.12" (Intl's bg-BG style for day + short month).
export function shortDate(dateKey: string): string {
  return shortDateFormat.format(fromDateKey(dateKey))
}

// --- Detail tiles (stage 12) -------------------------------------------------

const wholeNumber = new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 0 })

// "1015 хПа". (bg-BG does not group four-digit numbers, so no space.)
export function pressure(hectopascals: number): string {
  return `${wholeNumber.format(hectopascals)} хПа`
}

// "10 км", "4,5 км"; under a kilometre in metres: "800 м".
export function visibility(metres: number): string {
  if (metres < 1000) return `${wholeNumber.format(metres)} м`
  return `${oneDecimal.format(metres / 1000)} км`
}

// "BG" -> "България", from the JavaScript engine's built-in list of
// country names (Intl), so no list of our own to maintain.
const countryNames = new Intl.DisplayNames(["bg"], { type: "region" })
export function countryName(code: string): string {
  if (!code) return ""
  try {
    return countryNames.of(code) ?? code
  } catch {
    return code
  }
}

// Wind direction (OpenWeatherMap gives where the wind blows FROM, in
// degrees, 0 = north) as one of eight Bulgarian compass points. `from` is
// what the cards show ("от запад"): words, never a lone letter like "З",
// which reads as the digit 3 next to numbers (review fix 1). `long` is
// the adjective for screen readers ("западен вятър"). Each point covers
// 45°, centred on it (north = 337.5° to 22.5°).
const WIND_POINTS = [
  { short: "С", long: "северен", from: "от север" },
  { short: "СИ", long: "североизточен", from: "от североизток" },
  { short: "И", long: "източен", from: "от изток" },
  { short: "ЮИ", long: "югоизточен", from: "от югоизток" },
  { short: "Ю", long: "южен", from: "от юг" },
  { short: "ЮЗ", long: "югозападен", from: "от югозапад" },
  { short: "З", long: "западен", from: "от запад" },
  { short: "СЗ", long: "северозападен", from: "от северозапад" },
] as const
export function windDirection(degreesFromNorth: number): (typeof WIND_POINTS)[number] {
  const index = Math.round((((degreesFromNorth % 360) + 360) % 360) / 45) % 8
  return WIND_POINTS[index]!
}

// Hours and minutes are written by Intl in Bulgarian ("9 ч", "12 мин"),
// so no unit names of our own. Speed is the exception: Intl's Bulgarian
// data writes km/h in Latin letters ("7 km/h", checked in Chrome and
// Node), so it is written here like "м/с" above.
const hours = new Intl.NumberFormat("bg-BG", { style: "unit", unit: "hour", unitDisplay: "short" })
const minutes = new Intl.NumberFormat("bg-BG", { style: "unit", unit: "minute", unitDisplay: "short" })

// m/s -> "6 км/ч" (1 m/s = 3.6 km/h).
export function windKmh(metresPerSecond: number): string {
  return `${wholeNumber.format(metresPerSecond * 3.6)} км/ч`
}

// 33 120 s -> "9 ч 12 мин"; a whole number of hours -> "16 ч".
export function duration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60)
  const h = hours.format(Math.floor(totalMinutes / 60))
  return totalMinutes % 60 === 0 ? h : `${h} ${minutes.format(totalMinutes % 60)}`
}
