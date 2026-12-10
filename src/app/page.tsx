// The landing page at "/": the public front door. Its one job is to get
// a visitor to sign up.
//
// A server component. Everything it needs is fetched HERE, on the server,
// before the HTML is sent (build spec Part F, item 4):
// - who the visitor is: getUser() verifies the cookie with Supabase, never
//   just trusting it, so a logged-in visitor gets "Към таблото" with no
//   flash of the wrong buttons;
// - Sofia's current weather and forecast, for the hero's live line and
//   the product panel. Those requests are cached for 10 minutes and shared
//   by every visitor, so the landing page costs the free quota almost
//   nothing however many people open it.
// All three are fetched at the same time (Promise.all), not one after the
// other. If Sofia's data is missing, the part that needs it is left out:
// never a broken number.
//
// Stage 4 of the Day 5 build: header, hero and product panel are real.
// The sections below are TEMPORARY scaffolding with the ids the header
// links jump to, replaced from stage 5 on.

import { createClient } from "@/lib/supabase/server"
import { fetchCurrentWeather, fetchForecast } from "@/lib/openweather"
import { SiteHeader } from "@/components/site-header"
import { SECTION_LINKS } from "@/components/header-shared"
import { Hero } from "@/components/landing/hero"
import { ProductPanel } from "@/components/landing/product-panel"

// Sofia by coordinates, not by name: no ambiguity about which "Sofia".
const SOFIA = { lat: 42.6977, lon: 23.3219 }

export default async function Home() {
  const supabase = await createClient()
  const [
    {
      data: { user },
    },
    sofia,
    sofiaForecast,
  ] = await Promise.all([
    supabase.auth.getUser(),
    fetchCurrentWeather(SOFIA),
    fetchForecast(SOFIA),
  ])

  return (
    <>
      <SiteHeader variant="landing" isLoggedIn={user !== null} />
      <main className="flex-1">
        <Hero sofia={sofia.ok ? sofia.data : null} isLoggedIn={user !== null} />
        {sofia.ok && sofiaForecast.ok && (
          <ProductPanel current={sofia.data} forecast={sofiaForecast.data} />
        )}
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
