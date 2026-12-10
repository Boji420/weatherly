// ---------------------------------------------------------------------------
// Our own shape: what /api/weather returns to the browser.
// The rest of the app only ever sees this, never the raw upstream JSON.
// ---------------------------------------------------------------------------

export type CurrentWeather = {
  city: string
  country: string
  lat: number
  lon: number
  tempC: number
  feelsLikeC: number
  condition: string // short group, e.g. "Clear", "Rain"
  description: string // longer text, e.g. "light rain"
  icon: string // OpenWeatherMap icon code, e.g. "10d"
  humidity: number // percent, 0-100
  windMs: number // metres per second
  observedAt: number // Unix time in seconds (when the reading was taken)
  // Seconds east of UTC, from OpenWeatherMap's `timezone` field. Needed to
  // show a city's local time (build spec Part F, item 6).
  timezoneOffset: number
  // Day 5 stage 12, for the detail tiles. All four arrive in the SAME
  // /data/2.5/weather response we already ask for: no extra request.
  // null when OpenWeatherMap leaves the field out (it can, e.g. no
  // sunrise in polar night).
  pressureHpa: number | null // sea-level air pressure, hectopascals
  visibilityM: number | null // metres; OpenWeatherMap caps it at 10 000
  sunrise: number | null // Unix time in seconds (UTC)
  sunset: number | null
  // Dashboard v2 (Part J), same response again, no extra request.
  windDeg: number | null // where the wind blows FROM, degrees (0 = north)
  windGustMs: number | null // OpenWeatherMap only sends gusts sometimes
  cloudsPct: number | null // cloud cover, percent
}

// ---------------------------------------------------------------------------
// OpenWeatherMap's shape: what /data/2.5/weather sends back to our server.
// Only the fields we actually read are typed. The real response has more,
// but typing fields we never use would just be guesswork to maintain.
// ---------------------------------------------------------------------------

export type OpenWeatherCondition = {
  id: number
  main: string
  description: string
  icon: string
}

export type OpenWeatherCurrentResponse = {
  coord: { lon: number; lat: number }
  weather: OpenWeatherCondition[]
  main: {
    temp: number
    feels_like: number
    humidity: number
    pressure?: number // hPa
  }
  visibility?: number // metres
  wind: { speed: number; deg?: number; gust?: number }
  clouds?: { all?: number } // percent
  dt: number
  // country is absent for some coordinates (open sea); sunrise/sunset can
  // be absent too (polar day/night).
  sys: { country?: string; sunrise?: number; sunset?: number }
  timezone: number // shift from UTC in seconds
  name: string
}

// What OpenWeatherMap sends when something goes wrong (bad key, unknown city).
// "cod" is a string in error responses, which is why it is typed loosely.
export type OpenWeatherErrorResponse = {
  cod: string | number
  message: string
}

// ===========================================================================
// Day 3 — forecast and city search
// ===========================================================================

// --- Our own shapes (what our routes send to the browser) ------------------

// One 3-hour reading, used by the "next 24 hours" strip.
export type HourlyBlock = {
  time: number // Unix time in seconds (UTC)
  tempC: number
  icon: string // OpenWeatherMap icon code, e.g. "10d"
  condition: string // Bulgarian description from lang=bg, e.g. "слаб дъжд"
  pop: number // probability of precipitation, 0 to 1
}

// One day in the 5-day list.
export type DailyForecast = {
  date: string // the city's local calendar date, "YYYY-MM-DD"
  minC: number
  maxC: number
  icon: string // from the reading closest to local midday
  condition: string
  // The day's wettest 3-hour reading: its chance of rain (0 to 1) and its
  // time (Unix seconds, UTC). For the landing page's "Ще вали ли утре?".
  maxPop: number
  maxPopTime: number
}

// What /api/forecast returns.
// timezoneOffset is not in the original plan. It is needed because
// OpenWeatherMap gives the city's timezone only as a shift in seconds
// (e.g. 7200 for Sofia in winter), not as a name like "Europe/Sofia".
// The browser needs that number to show times in the city's local time.
export type ForecastResponse = {
  timezoneOffset: number // seconds east of UTC
  hourly: HourlyBlock[]
  daily: DailyForecast[]
}

// One match from /api/geocode.
export type CitySearchResult = {
  name: string // Bulgarian name when OpenWeatherMap has one, else the default
  country: string // two-letter code, e.g. "BG"
  state?: string
  lat: number
  lon: number
}

// --- OpenWeatherMap's shapes (what upstream sends to our server) -----------
// As above: only the fields we actually read.

// One entry in /data/2.5/forecast's "list" array (40 of them, 3 hours apart).
export type OpenWeatherForecastItem = {
  dt: number // Unix time in seconds (UTC)
  main: { temp: number; temp_min: number; temp_max: number }
  weather: OpenWeatherCondition[]
  pop: number // 0 to 1
}

export type OpenWeatherForecastResponse = {
  list: OpenWeatherForecastItem[]
  city: {
    name: string
    country: string
    timezone: number // shift from UTC in seconds
  }
}

// --- Open-Meteo's geocoding shape (city search only) -----------------------
// Chosen on Day 3 over OpenWeatherMap's geocoder, which matches whole names
// only and cannot autocomplete. With language=bg, names come in Bulgarian.

export type OpenMeteoGeocodeItem = {
  name: string // e.g. "Пловдив"
  latitude: number
  longitude: number
  // GeoNames place type. "PPL…" = populated place (PPL village/town,
  // PPLA regional centre, PPLC capital…); "PK" peak, "AIRP" airport, etc.
  feature_code?: string
  country_code?: string // two-letter code, e.g. "BG"
  admin1?: string // top-level region, e.g. "Област София град"
}

// "results" is left out entirely when nothing matches.
export type OpenMeteoGeocodeResponse = {
  results?: OpenMeteoGeocodeItem[]
}

// ---------------------------------------------------------------------------
// Air quality (Part J0): what /api/air returns to the browser.
// From OpenWeatherMap's free /data/2.5/air_pollution (now) and
// /data/2.5/air_pollution/forecast (hourly, about 4 days).
// ---------------------------------------------------------------------------

// OpenWeatherMap's own index: 1 good, 2 fair, 3 moderate, 4 poor, 5 very poor.
export type AqiLevel = 1 | 2 | 3 | 4 | 5

export type AirQuality = {
  aqi: AqiLevel
  // Concentrations in micrograms per cubic metre (µg/m³).
  pm2_5: number
  pm10: number
  o3: number
  no2: number
  observedAt: number // Unix time in seconds (UTC)
  forecast: { time: number; aqi: AqiLevel; pm2_5: number }[] // one per hour
}

export type OpenWeatherAirItem = {
  dt: number
  main: { aqi: number }
  components: { pm2_5: number; pm10: number; o3: number; no2: number }
}

export type OpenWeatherAirResponse = {
  list: OpenWeatherAirItem[]
}
