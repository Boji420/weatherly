// "Една прогноза, която се чете с един поглед." (build spec B4): a
// two-tone statement and Sofia's next 24 hours, shown in the dashboard's
// real "Прогноза на всеки 3 часа" card (Part J). (The feature chip
// rows that were under the curve are gone: the orbit section's three
// columns, spec G1, say the same thing.)

import type { ReactNode } from "react"
import { Reveal } from "@/components/reveal"

// `curve`: Sofia's hourly card, streamed in (landing-streams.tsx). The
// statement itself is sent at once.
export function StatementSection({ curve }: { curve: ReactNode }) {
  return (
    <section className="page-container section-y">
      <Reveal>
        {/* Two tones: the claim, then its proof in a quieter colour. */}
        <h2 className="max-w-[960px] type-statement text-pretty text-foreground">
          Една прогноза, която се чете с един поглед.{" "}
          <span className="text-tone-2">Температура, валежи и вятър — събрани на едно място.</span>
        </h2>
      </Reveal>

      {curve}
    </section>
  )
}
