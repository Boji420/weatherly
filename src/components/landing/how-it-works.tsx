// "Как работи" (build spec B6, Part F item 3): the security story, as a
// diagram. A deep navy band on the light page (`night`), the warm dark
// `surface` on the dark page, with a faint grid of dots.

import { Reveal } from "@/components/reveal"
import { SecurityDiagram } from "./security-diagram"

export function HowItWorks() {
  return (
    <section id="how-it-works" className="dot-grid bg-night text-on-sky dark:bg-surface">
      <div className="page-container section-y flex flex-col items-center text-center">
        <Reveal>
          <h2 className="max-w-[880px] type-h2 text-balance">
            Сигурно по дизайн. <span className="text-on-sky/60">API ключът никога не стига до браузъра.</span>
          </h2>
        </Reveal>

        <div className="mt-14 w-full sm:mt-20">
          <SecurityDiagram />
        </div>

        <p className="mt-12 max-w-[560px] type-body text-pretty text-on-sky/60 sm:mt-16">
          Любимите Ви градове са защитени на ниво база данни — всеки потребител вижда само своите.
        </p>
      </div>
    </section>
  )
}
