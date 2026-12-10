// Three rows of feature chips under the 24-hour curve (build spec B4,
// Vantage's feature list): a label on the left, chips on the right.
// Every chip names something the app really does today.
//
// The chips arrive one after another as the row scrolls into view
// (reveal token, 80ms apart).

import { revealStaggerMs } from "@/lib/motion"
import { Reveal } from "@/components/reveal"
import { FEATURE_ICONS, type FeatureIconName } from "./feature-icons"

const ROWS: { label: string; chips: { icon: FeatureIconName; text: string }[] }[] = [
  {
    label: "Времето сега",
    chips: [
      { icon: "thermometer", text: "Температура" },
      { icon: "feelsLike", text: "Усеща се като" },
      { icon: "humidity", text: "Влажност" },
      { icon: "wind", text: "Вятър" },
    ],
  },
  {
    label: "Планирайте напред",
    chips: [
      { icon: "hours", text: "24 часа" },
      { icon: "days", text: "5 дни" },
      { icon: "rainMap", text: "Карта на валежите" },
    ],
  },
  {
    label: "Вашите градове",
    chips: [
      { icon: "favourites", text: "Любими" },
      { icon: "sync", text: "Синхронизация между устройства" },
      { icon: "theme", text: "Светла и тъмна тема" },
    ],
  },
]

export function FeatureRows() {
  return (
    <dl>
      {ROWS.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-5 border-t border-border pt-[30px] pb-8 md:flex-row md:items-center md:justify-between"
        >
          <dt className="text-[20px] leading-[1.3] font-medium tracking-[-0.02em] text-foreground">{row.label}</dt>
          <dd>
            <ul className="flex flex-wrap gap-2.5 md:justify-end">
              {row.chips.map((chip, index) => (
                <li key={chip.text}>
                  <Reveal delayMs={index * revealStaggerMs} y="12px">
                    <span className="flex h-[46px] items-center gap-2 rounded-md border border-border bg-background py-2.5 pr-[17px] pl-2.5 text-[16px] font-medium text-foreground shadow-chip">
                      <span className="text-muted">{FEATURE_ICONS[chip.icon]}</span>
                      {chip.text}
                    </span>
                  </Reveal>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  )
}
