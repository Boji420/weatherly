// The whole dashboard screen: header, the "logged in as" line for phones,
// and the interactive dashboard. Used by the real page (/dashboard, after
// the login check) and by the development-only preview
// (/styleguide/dashboard), so the preview is always exactly the real thing.
//
// No "use client": this part is drawn on the server. Only
// <WeatherDashboard /> inside it runs in the browser.

import { SiteHeader } from "@/components/site-header"
import { WeatherDashboard } from "@/components/weather-dashboard"
import type { SavedFavorite } from "@/types/database"

type DashboardViewProps = {
  email: string
  favorites: SavedFavorite[] | null // null = could not be read
}

export function DashboardView({ email, favorites }: DashboardViewProps) {
  return (
    <>
      <SiteHeader variant="app" email={email} />
      {/* page-container: the same 1280px column as the header, so the
          dashboard's edges line up with the logo and the logout button. */}
      <main className="page-container flex flex-1 flex-col pt-4 pb-16 sm:pt-6 sm:pb-24">
        {/* Shown here too because the header hides it on small screens. */}
        <p className="mb-3 truncate text-center type-small text-on-sky sm:hidden">Влезли сте като {email}</p>
        <WeatherDashboard favorites={favorites} />
      </main>
    </>
  )
}
