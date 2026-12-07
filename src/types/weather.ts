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
  }
  wind: { speed: number }
  dt: number
  sys: { country?: string } // absent for some coordinates, e.g. open sea
  timezone: number // shift from UTC in seconds
  name: string
}

// What OpenWeatherMap sends when something goes wrong (bad key, unknown city).
// "cod" is a string in error responses, which is why it is typed loosely.
export type OpenWeatherErrorResponse = {
  cod: string | number
  message: string
}
