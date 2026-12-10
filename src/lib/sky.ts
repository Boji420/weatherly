// From OpenWeatherMap's icon code to everything visual about the weather:
// which sky to paint, whether it is night, and which Meteocons icon to use.
//
// The icon code is two digits + a letter, e.g. "04n":
// - the digits are the condition group (01 clear, 02 few clouds,
//   03/04 clouds, 09/10 rain, 11 thunderstorm, 13 snow, 50 mist/fog)
// - the letter is day ("d") or night ("n"), which OpenWeatherMap already
//   works out from that city's own sunrise and sunset.
// So one short code answers both "what weather" and "day or night".

export type SkyFamily = "clear" | "partly" | "cloudy" | "rain" | "storm" | "snow" | "fog"

// The painted hero panel has fewer palettes: partly cloudy is painted as
// clear (with its clouds), a storm as rain.
export type PaintFamily = "clear" | "cloudy" | "rain" | "snow" | "fog"

export type Sky = {
  family: SkyFamily
  paint: PaintFamily
  isNight: boolean
}

const FAMILY_BY_GROUP: Record<string, SkyFamily> = {
  "01": "clear",
  "02": "partly",
  "03": "cloudy",
  "04": "cloudy",
  "09": "rain",
  "10": "rain",
  "11": "storm",
  "13": "snow",
  "50": "fog",
}

const PAINT_BY_FAMILY: Record<SkyFamily, PaintFamily> = {
  clear: "clear",
  partly: "clear",
  cloudy: "cloudy",
  rain: "rain",
  storm: "rain",
  snow: "snow",
  fog: "fog",
}

export function skyFor(icon: string): Sky {
  // An unknown or missing code falls back to a neutral cloudy sky.
  const family = FAMILY_BY_GROUP[icon.slice(0, 2)] ?? "cloudy"
  return { family, paint: PAINT_BY_FAMILY[family], isNight: icon.endsWith("n") }
}

// The CSS variable holding the sky gradient (defined in globals.css),
// e.g. "var(--ios-sky-cloudy-night)".
export function skyGradient(sky: Sky): string {
  return `var(--ios-sky-${sky.family}-${sky.isNight ? "night" : "day"})`
}

// --- Icons -------------------------------------------------------------------
// Meteocons (Bas Milius, MIT), copied into public/icons/meteocons/:
// animated/ for normal use, still/ for visitors who ask for reduced motion.

const ICON_BY_CODE: Record<string, string> = {
  "01d": "clear-day",
  "01n": "clear-night",
  "02d": "partly-cloudy-day",
  "02n": "partly-cloudy-night",
  "03d": "cloudy",
  "03n": "cloudy",
  "04d": "overcast-day",
  "04n": "overcast-night",
  "09d": "rain",
  "09n": "rain",
  "10d": "partly-cloudy-day-rain",
  "10n": "partly-cloudy-night-rain",
  "11d": "thunderstorms-day",
  "11n": "thunderstorms-night",
  "13d": "snow",
  "13n": "snow",
  "50d": "fog-day",
  "50n": "fog-night",
}

export function meteoconName(icon: string): string {
  return ICON_BY_CODE[icon] ?? "cloudy"
}

// --- Readability shade (light mode) ------------------------------------------
// White text sits straight on the sky (the city, the temperature, the
// favourites' mini skies), so a navy shade is laid over the sky behind it
// (globals.css: --dash-sky-shade, .mini-sky-shade). Pale day skies need a
// deeper shade than dark ones to keep small white text at 4.5:1 (WCAG AA).
// These multipliers were calculated from the gradient colours in
// globals.css: the smallest factor that gives >= 4.6:1 for the 17px
// "Макс./Мин." line and the favourites' condition line. Dark mode has its
// own, deeper shade and does not use them.
const SHADE_BY_SKY: Partial<Record<`${SkyFamily}-${"day" | "night"}`, number>> = {
  "snow-day": 2.3,
  "fog-day": 1.95,
  "partly-day": 1.7,
  "clear-day": 1.55,
  "cloudy-day": 1.25,
}

export function skyShade(sky: Sky | null): number {
  if (!sky) return 1
  return SHADE_BY_SKY[`${sky.family}-${sky.isNight ? "night" : "day"}`] ?? 1
}
