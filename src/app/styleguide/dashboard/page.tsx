// /styleguide/dashboard: a DEVELOPMENT-ONLY preview of the dashboard.
//
// Why it exists: the real /dashboard needs a logged-in account, and the
// automated screenshots used to check each build stage cannot log in.
// This page renders the very same <DashboardView /> with live weather
// (the dashboard fetches Sofia through our own /api routes, as usual) and
// three fixed example favourites, without any login.
//
// Why it is safe: it does not exist on the live site. On Vercel (and in
// any `next build`), NODE_ENV is "production", so the page answers 404
// before drawing anything. Only `next dev` on this computer can show it.
//
// What it cannot do: save or remove a favourite. Those buttons still call
// the real server actions, which ask Supabase who is logged in, find
// nobody, and answer "Сесията Ви е изтекла. Моля, влезте отново." That
// is useful too: it shows the error message working.
//
// Extra states for checking: ?favorites=empty (none saved yet) and
// ?favorites=error (the server could not read them).

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DashboardView } from "@/components/dashboard/dashboard-view"
import type { SavedFavorite } from "@/types/database"

export const metadata: Metadata = {
  title: "Табло (преглед) · Weatherly",
  robots: { index: false, follow: false },
}

// Fixed example cities (build spec Part F item 9 uses the same three).
// The ids are made up but shaped like real database ids.
const EXAMPLE_FAVORITES: SavedFavorite[] = [
  { id: "00000000-0000-4000-8000-000000000001", city_name: "София", country: "BG", lat: 42.6977, lon: 23.3219 },
  { id: "00000000-0000-4000-8000-000000000002", city_name: "Пловдив", country: "BG", lat: 42.1354, lon: 24.7453 },
  { id: "00000000-0000-4000-8000-000000000003", city_name: "Варна", country: "BG", lat: 43.2141, lon: 27.9147 },
]

export default async function DashboardPreviewPage({ searchParams }: PageProps<"/styleguide/dashboard">) {
  if (process.env.NODE_ENV === "production") notFound()

  const mode = (await searchParams).favorites
  const favorites = mode === "error" ? null : mode === "empty" ? [] : EXAMPLE_FAVORITES

  return <DashboardView email="preview@example.com" favorites={favorites} />
}
