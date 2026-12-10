// The footer (build spec B10): the wordmark and one line about the
// product, then three columns of links. The "Данни" column is also the
// credits: every outside source the product relies on, linked.
// No social icons: Weatherly has no accounts there.

import type { ReactNode } from "react"
import Link from "next/link"
import { SECTION_LINKS } from "@/components/header-shared"
import { Wordmark } from "@/components/site-header"

const ACCOUNT_LINKS = [
  { href: "/login", label: "Вход" },
  { href: "/signup", label: "Регистрация" },
]

const DATA_LINKS = [
  { href: "https://openweathermap.org", label: "OpenWeatherMap" },
  { href: "https://open-meteo.com", label: "Open-Meteo" },
  { href: "https://www.ventusky.com", label: "Ventusky" },
  { href: "https://github.com/basmilius/meteocons", label: "Meteocons" },
]

const linkClass = "text-[15px] text-muted transition-colors motion-ui hover:text-foreground"

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="page-container grid gap-12 py-16 sm:grid-cols-[1.6fr_1fr_1fr_1fr] sm:py-20">
        <div className="flex flex-col items-start gap-3">
          <Wordmark href="/" />
          <p className="type-body text-muted">Прогноза за времето за всеки град.</p>
          <p className="type-small text-muted">© 2026 Weatherly</p>
          {/* The source code (live review fix 9). */}
          <a href="https://github.com/Boji420/weatherly" className={linkClass}>
            GitHub
          </a>
        </div>

        {/* Phones: the three columns sit two per row under the wordmark. */}
        <div className="grid grid-cols-2 gap-10 sm:contents">
          <FooterColumn title="Продукт">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                {/* A plain <a>: these jump within the landing page (the
                    footer is only used there). */}
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </FooterColumn>
          <FooterColumn title="Акаунт">
            {ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </FooterColumn>
          <FooterColumn title="Данни">
            {DATA_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </FooterColumn>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="type-eyebrow text-foreground">{title}</h2>
      <ul className="mt-4 flex flex-col gap-3">{children}</ul>
    </div>
  )
}
