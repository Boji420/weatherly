// /dashboard — only for logged-in users. A server component.
//
// The proxy already redirects logged-out visitors, but this page checks
// AGAIN on its own (the second gate). If the proxy's matcher were ever
// changed by mistake, this check still keeps the page private.
//
// getUser() asks the Supabase auth server to verify the cookie. We never
// use getSession() here: it reads the cookie and trusts it without
// checking, and a cookie can be forged.
//
// Split of responsibilities (Day 3):
// - This server component decides WHO may see the page. That has to happen
//   on the server, before any HTML is sent, using a verified cookie.
// - <WeatherDashboard /> is a client component that decides WHAT is shown:
//   it holds the selected city, which changes as the visitor clicks.

import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SiteHeader } from "@/components/site-header"
import { WeatherDashboard } from "@/components/weather-dashboard"
import type { SavedFavorite } from "@/types/database"

export const metadata: Metadata = { title: "Табло · Weatherly" }

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Favourites are read here, on the server, as part of building the page:
  // they arrive in the first HTML, with no extra round trip from the
  // browser and no "loading favourites" flash. RLS means this query can
  // only ever return this user's rows; the .eq() says the same thing
  // explicitly, so the code does not silently rely on the policy alone.
  const { data, error } = await supabase
    .from("favorites")
    .select("id, city_name, country, lat, lon")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .overrideTypes<SavedFavorite[], { merge: false }>()

  if (error) {
    // Logged for us; the page still renders, and the list shows its error.
    console.error(`[dashboard] could not read favorites: ${error.code}`)
  }
  // null = "could not load", which is different from [] = "none saved yet".
  const favorites: SavedFavorite[] | null = error ? null : data

  return (
    <>
      <SiteHeader variant="app" email={user.email ?? ""} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {/* Shown here too because the header hides it on small screens. */}
        <p className="text-sm text-muted sm:hidden">Влезли сте като {user.email}</p>
        <WeatherDashboard favorites={favorites} />
      </main>
    </>
  )
}
