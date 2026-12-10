// The landing page's two big buttons, used in the hero and again in the
// final call to action (build spec B2, B9), so both always match.
//
// Logged out: "Създайте безплатен акаунт" (sign-up) + "Вход" (login).
// Logged in: one button, "Към таблото". The page decides who is logged
// in on the server, so the right buttons are in the first HTML.

import Link from "next/link"
import { primaryButtonClass, secondaryButtonClass } from "@/components/button-styles"

const bigButton = "h-11 w-full px-5 text-[16px] sm:w-auto"

export function CtaButtons({ isLoggedIn }: { isLoggedIn: boolean }) {
  if (isLoggedIn) {
    return (
      <div className="flex w-full justify-center">
        <Link href="/dashboard" className={`${primaryButtonClass} ${bigButton}`}>
          Към таблото
        </Link>
      </div>
    )
  }
  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
      <Link href="/signup" className={`${primaryButtonClass} ${bigButton}`}>
        Създайте безплатен акаунт
      </Link>
      <Link href="/login" className={`${secondaryButtonClass} ${bigButton}`}>
        Вход
      </Link>
    </div>
  )
}
