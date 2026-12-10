// The whole dashboard screen. Used by the real page (/dashboard, after
// the login check) and by the development-only preview
// (/styleguide/dashboard), so the preview is always exactly the real thing.
//
// Dashboard v2 (spec Part J) has no site header: the sidebar holds the
// logo, the theme toggle and logout, and the top bar the search.
//
// No "use client": this part is drawn on the server. Only
// <WeatherDashboard /> inside it runs in the browser.

import { WeatherDashboard } from "@/components/weather-dashboard"
import type { SavedFavorite } from "@/types/database"

type DashboardViewProps = {
  email: string
  favorites: SavedFavorite[] | null // null = could not be read
}

export function DashboardView({ email, favorites }: DashboardViewProps) {
  return <WeatherDashboard favorites={favorites} email={email} />
}
