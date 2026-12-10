// The landing page at "/": the public front door. Its one job is to get
// a visitor to sign up.
//
// A server component. The only thing it waits for before sending the
// page is who the visitor is: getUser() verifies the cookie with
// Supabase (never just trusting it), so a logged-in visitor gets "Към
// таблото" with no flash of the wrong buttons.
//
// All the weather is fetched on the server too (build spec Part F, item
// 4), but STREAMED: every part that shows weather lives in
// landing-streams.tsx inside its own <Suspense>, so the header, the hero
// and the buttons appear at once and each weather part slides into a
// space of its own size when its data arrives. Each request has a 4 s
// limit; a city or a Sofia reading that fails or is too slow is simply
// left out. The requests are cached for 10 minutes and shared by every
// visitor: at most 24 OpenWeatherMap calls per 10 minutes in total.
//
// The page, top to bottom: header · hero · product panel · city marquee ·
// orbit · statement + hourly card · bento "Функции" · "Как работи" · globe ·
// sky wall · final CTA · footer. Lenis smooth scrolling (SmoothScroll)
// runs on this page only.

import { createClient } from "@/lib/supabase/server"
import { SiteHeader } from "@/components/site-header"
import { Hero } from "@/components/landing/hero"
import { OrbitSection } from "@/components/landing/orbit-section"
import { StatementSection } from "@/components/landing/statement-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { SmoothScroll } from "@/components/landing/smooth-scroll"
import { GlobeSection } from "@/components/landing/globe-section"
import { SkyWall } from "@/components/landing/sky-wall"
import { FinalCta } from "@/components/landing/final-cta"
import { SiteFooter } from "@/components/site-footer"
import {
  BentoStream,
  CtaLiveLineStream,
  CurveStream,
  GlobeStream,
  HeroLiveLineStream,
  MarqueeStream,
  OrbitStageStream,
  ProductPanelStream,
  SkyWallStripStream,
} from "@/components/landing/landing-streams"

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const isLoggedIn = user !== null

  return (
    <>
      <SiteHeader variant="landing" isLoggedIn={isLoggedIn} />
      <SmoothScroll />
      <main className="flex-1">
        <Hero liveLine={<HeroLiveLineStream />} isLoggedIn={isLoggedIn} />
        <ProductPanelStream />
        <MarqueeStream />
        <OrbitSection stage={<OrbitStageStream />} />
        <StatementSection curve={<CurveStream />} />
        <BentoStream isLoggedIn={isLoggedIn} />
        <HowItWorks />
        <GlobeSection globe={<GlobeStream />} />
        <SkyWall strip={<SkyWallStripStream />} />
        <FinalCta liveLine={<CtaLiveLineStream />} isLoggedIn={isLoggedIn} />
      </main>
      <SiteFooter />
    </>
  )
}
