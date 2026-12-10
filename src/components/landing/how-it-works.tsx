// "Как работи" (build spec B6, Part F item 3): the security story, as a
// diagram, on the raised `surface` colour in both themes (light grey on
// the light page, warm dark on the dark page), with a faint grid of dots.
// Text and lines use the normal text colour: in dark mode that is the
// same cream as before, so only light mode changed (Day 5 review: the
// globe is now the light page's only navy band).

import { Reveal } from "@/components/reveal"
import { SecurityDiagram } from "./security-diagram"

export function HowItWorks() {
  return (
    <section id="how-it-works" className="dot-grid bg-surface text-foreground">
      <div className="page-container section-y flex flex-col items-center text-center">
        <Reveal>
          <h2 className="max-w-[880px] type-h2 text-balance">
            Сигурно по дизайн. <span className="text-muted">API ключът никога не стига до браузъра.</span>
          </h2>
        </Reveal>

        <div className="mt-14 w-full sm:mt-20">
          <SecurityDiagram />
        </div>

        <p className="mt-12 max-w-[560px] type-body text-pretty text-muted sm:mt-16">
          Любимите Ви градове са защитени на ниво база данни — всеки потребител вижда само своите.
        </p>
      </div>
    </section>
  )
}
