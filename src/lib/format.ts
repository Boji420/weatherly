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

// "12°": no space before the degree sign, per BULGARIAN-COPY.md.
export function degrees(celsius: number): string {
  return `${Math.round(celsius)}°`
}

// "3,4°": one decimal, Bulgarian decimal comma (build spec Part F, item 8).
// signDisplay "negative": a reading like -0.04 shows "0,0°", not "-0,0°".
const temperatureOneDecimal = new Intl.NumberFormat("bg-BG", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "negative",
})
export function degreesOneDecimal(celsius: number): string {
  return `${temperatureOneDecimal.format(celsius)}°`
}

// "8,2 м/с": Bulgarian decimal comma.
export function windSpeed(metresPerSecond: number): string {
  return `${oneDecimal.format(metresPerSecond)} м/с`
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
// degrees, 0 = north) as one of eight Bulgarian compass points: a short
// form to show and the full name for screen readers. Each point covers
// 45°, centred on it (north = 337.5° to 22.5°).
const WIND_POINTS = [
  { short: "С", long: "северен" },
  { short: "СИ", long: "североизточен" },
  { short: "И", long: "източен" },
  { short: "ЮИ", long: "югоизточен" },
  { short: "Ю", long: "южен" },
  { short: "ЮЗ", long: "югозападен" },
  { short: "З", long: "западен" },
  { short: "СЗ", long: "северозападен" },
] as const
export function windDirection(degreesFromNorth: number): (typeof WIND_POINTS)[number] {
  const index = Math.round((((degreesFromNorth % 360) + 360) % 360) / 45) % 8
  return WIND_POINTS[index]!
}
