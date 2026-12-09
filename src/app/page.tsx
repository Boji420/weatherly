// The landing page at "/": the public front door. Its one job is to get
// a visitor to sign up.
//
// A server component. It asks Supabase who the visitor is ON THE SERVER
// (getUser() verifies the cookie with Supabase, never just trusting it),
// so the header can show "Към таблото" to someone already logged in,
// with no flash of the wrong buttons.
//
// Stage 2 of the Day 5 build: only the header is real. The blocks below it
// are TEMPORARY scaffolding, replaced section by section from stage 3:
// a colourful block to see the header's frosted glass when scrolling, and
// empty sections with the ids the header links jump to.

import { createClient } from "@/lib/supabase/server"
import { SiteHeader } from "@/components/site-header"
import { SECTION_LINKS } from "@/components/header-shared"

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <>
      <SiteHeader variant="landing" isLoggedIn={user !== null} />
      <main className="flex-1">
        <div className="page-container pt-16 pb-24">
          <div className="h-[420px] rounded-lg bg-sky-gradient" />
        </div>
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
