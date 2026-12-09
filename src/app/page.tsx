// The landing page at "/": the public front door. Its one job is to get
// a visitor to sign up.
//
// A server component. Everything it needs is fetched HERE, on the server,
// before the HTML is sent (build spec Part F, item 4):
// - who the visitor is: getUser() verifies the cookie with Supabase, never
//   just trusting it, so a logged-in visitor gets "Към таблото" with no
//   flash of the wrong buttons;
// - Sofia's current weather, for the hero's live line. That request is
//   cached for 10 minutes and shared by every visitor, so the landing page
//   costs the free quota almost nothing however many people open it.
// The two are fetched at the same time (Promise.all), not one after the
// other.
//
// Stage 3 of the Day 5 build: header and hero are real. The sections
// below are TEMPORARY scaffolding with the ids the header links jump to,
// replaced from stage 4 on.

import { createClient } from "@/lib/supabase/server"
import { fetchCurrentWeather } from "@/lib/openweather"
import { SiteHeader } from "@/components/site-header"
import { SECTION_LINKS } from "@/components/header-shared"
import { Hero } from "@/components/landing/hero"

// Sofia by coordinates, not by name: no ambiguity about which "Sofia".
const SOFIA = { lat: 42.6977, lon: 23.3219 }

export default async function Home() {
  const supabase = await createClient()
  const [
    {
      data: { user },
    },
    sofia,
  ] = await Promise.all([supabase.auth.getUser(), fetchCurrentWeather(SOFIA)])

  return (
    <>
      <SiteHeader variant="landing" isLoggedIn={user !== null} />
      <main className="flex-1">
        <Hero sofia={sofia.ok ? sofia.data : null} isLoggedIn={user !== null} />
        {SECTION_LINKS.map((link) => (
          <section
            key={link.href}
            id={link.href.slice(1)}
            className="page-container section-y border-t border-border"
          >
            <p className="type-eyebrow text-muted">{link.label}</p>
            <div className="mt-6 h-[480px] rounded-lg border border-border bg-surface" />
          </section>
        ))}
      </main>
    </>
  )
}
