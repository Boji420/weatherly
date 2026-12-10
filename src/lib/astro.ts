// Sky calculations for the dashboard (Part J0). No API: plain arithmetic
// from the date and from numbers OpenWeatherMap already sent us.

// --- The moon ------------------------------------------------------------------
//
// The moon goes from new to new again every 29.530588 days (the "synodic
// month"). So if we know one moment when it was new, its age today is the
// time since then, wrapped round that cycle. The reference is the new
// moon of 6 January 2000, 18:14 UTC, the one astronomers use as a
// starting point.

const SYNODIC_MONTH_DAYS = 29.530588
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14)
const DAY_MS = 86_400_000

// The eight names, in order through the cycle (BULGARIAN-COPY.md, "Фази на луната").
export const MOON_PHASES = [
  "Новолуние",
  "Нарастващ сърп",
  "Първа четвърт",
  "Нарастваща луна",
  "Пълнолуние",
  "Намаляваща луна",
  "Последна четвърт",
  "Намаляващ сърп",
] as const

export type MoonPhase = {
  name: (typeof MOON_PHASES)[number]
  // How far through the cycle: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter.
  cycle: number
  // Share of the disc that is lit, 0 to 1.
  illumination: number
}

export function moonPhase(at: Date): MoonPhase {
  const days = (at.getTime() - KNOWN_NEW_MOON_MS) / DAY_MS
  const age = ((days % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS
  const cycle = age / SYNODIC_MONTH_DAYS
  // The lit share follows a cosine: 0 at new, 1 at full, 0.5 at the quarters.
  const illumination = (1 - Math.cos(cycle * 2 * Math.PI)) / 2
  // Eight equal slices of the cycle, each centred on its phase, so
  // "full" covers the days around the exact full moon.
  const index = Math.round(cycle * 8) % 8
  return { name: MOON_PHASES[index]!, cycle, illumination }
}

// --- Dew point -------------------------------------------------------------------
//
// The temperature at which the air would be saturated (dew or fog forms).
// Magnus formula with the Sonntag (1990) constants, good to about 0.4 °C
// between -45 °C and 60 °C.
export function dewPointC(tempC: number, humidityPct: number): number | null {
  if (humidityPct <= 0) return null
  const a = 17.62
  const b = 243.12
  const gamma = Math.log(humidityPct / 100) + (a * tempC) / (b + tempC)
  return (b * gamma) / (a - gamma)
}

// --- The sun ---------------------------------------------------------------------
//
// Where the sun is on its arc: 0 at sunrise, 1 at sunset, from the
// sunrise/sunset times in /weather. At night it is below the horizon:
// the share of the night that has passed, counted from sunset to the
// next sunrise (one day later, near enough for drawing).
export type SunPosition = { up: boolean; progress: number; dayLengthS: number }

export function sunPosition(nowS: number, sunriseS: number, sunsetS: number): SunPosition {
  const dayLengthS = sunsetS - sunriseS
  if (nowS >= sunriseS && nowS <= sunsetS) {
    return { up: true, progress: (nowS - sunriseS) / dayLengthS, dayLengthS }
  }
  const nightLengthS = 86_400 - dayLengthS
  const sinceSunset = nowS > sunsetS ? nowS - sunsetS : nowS - (sunsetS - 86_400)
  return { up: false, progress: Math.min(Math.max(sinceSunset / nightLengthS, 0), 1), dayLengthS }
}
