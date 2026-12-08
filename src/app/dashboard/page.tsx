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
// Placeholder for now; Day 3 fills it with real weather.

import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SiteHeader } from "@/components/site-header"
import { WeatherSearchTest } from "@/components/weather-search-test"

export const metadata: Metadata = { title: "Табло · Weatherly" }

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <>
      <SiteHeader email={user.email ?? ""} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {/* Shown here too because the header hides it on small screens. */}
        <p className="text-sm text-foreground/70 sm:hidden">Влезли сте като {user.email}</p>
        <div className="w-full max-w-md">
          <WeatherSearchTest />
        </div>
      </main>
    </>
  )
}
