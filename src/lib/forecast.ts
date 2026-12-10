import type {
  DailyForecast,
  HourlyBlock,
  OpenWeatherForecastItem,
} from "@/types/weather"

// Turns OpenWeatherMap's single list of 40 readings (one every 3 hours,
// 5 days) into the two views the dashboard shows. Pure functions: same input,
// same output, no network and no clock, so they are easy to read and test.

const HOURS_IN_STRIP = 8 // 8 readings x 3 hours = the next 24 hours
const DAYS_IN_LIST = 5
const LOCAL_MIDDAY_HOUR = 12

// --- The timezone shift ------------------------------------------------------
//
// OpenWeatherMap timestamps ("dt") are in UTC. A "day" in Sofia is not a day
// in UTC: 23:00 UTC on Monday is already 01:00 on Tuesday in Sofia (UTC+2).
// If we grouped by UTC date, that reading would land on the wrong day.
//
// The response tells us the city's offset in seconds (city.timezone, e.g.
// 7200). Adding it to dt gives a moment whose UTC clock reads the same as
// the city's wall clock. After the shift we only ever read the UTC fields
// (toISOString, getUTCHours), so the computer's own timezone never matters.

function toCityClock(dt: number, timezoneOffset: number): Date {
  return new Date((dt + timezoneOffset) * 1000)
}

// "2026-12-10": the city's local calendar date for a reading.
function localDateKey(dt: number, timezoneOffset: number): string {
  return toCityClock(dt, timezoneOffset).toISOString().slice(0, 10)
}

// 0-23: the city's local hour for a reading.
function localHour(dt: number, timezoneOffset: number): number {
  return toCityClock(dt, timezoneOffset).getUTCHours()
}

// --- Next 24 hours -----------------------------------------------------------

export function toHourly(items: OpenWeatherForecastItem[]): HourlyBlock[] {
  return items.slice(0, HOURS_IN_STRIP).map((item) => ({
    time: item.dt,
    tempC: item.main.temp,
    icon: item.weather[0]?.icon ?? "",
    condition: item.weather[0]?.description ?? "",
    pop: item.pop,
  }))
}

// --- 5 days ------------------------------------------------------------------

export function toDaily(
  items: OpenWeatherForecastItem[],
  timezoneOffset: number,
): DailyForecast[] {
  // 1. Group readings by local date. A Map keeps the dates in the order we
  //    first meet them, and the list is already in time order.
  const byDate = new Map<string, OpenWeatherForecastItem[]>()
  for (const item of items) {
    const key = localDateKey(item.dt, timezoneOffset)
    const group = byDate.get(key)
    if (group) group.push(item)
    else byDate.set(key, [item])
  }

  // 2. Summarise each day.
  const days: DailyForecast[] = []
  for (const [date, readings] of byDate) {
    // The reading closest to 12:00 local time represents the day, so a sunny
    // day is not shown with the 3am "clear night" icon.
    const midday = readings.reduce((best, r) =>
      Math.abs(localHour(r.dt, timezoneOffset) - LOCAL_MIDDAY_HOUR) <
      Math.abs(localHour(best.dt, timezoneOffset) - LOCAL_MIDDAY_HOUR)
        ? r
        : best,
    )

    // The wettest reading of the day (the first one, if several tie).
    const wettest = readings.reduce((best, r) => (r.pop > best.pop ? r : best))

    days.push({
      date,
      minC: Math.min(...readings.map((r) => r.main.temp_min)),
      maxC: Math.max(...readings.map((r) => r.main.temp_max)),
      icon: midday.weather[0]?.icon ?? "",
      condition: midday.weather[0]?.description ?? "",
      maxPop: wettest.pop,
      maxPopTime: wettest.dt,
    })
  }

  // 3. 40 readings starting "now" usually touch 6 local dates: today
  //    (partly over), 4 full days, and a sliver of a 6th. Keep the first 5.
  return days.slice(0, DAYS_IN_LIST)
}
