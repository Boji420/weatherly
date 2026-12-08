// /login — a thin server page that centres the (client) login form.
//
// It also reads ?error=link, which /auth/confirm adds when a confirmation
// link is invalid or expired, and passes the matching Bulgarian message
// to the form. Only known codes produce a message; anything else in the
// URL is ignored.

import type { Metadata } from "next"
import { LoginForm } from "@/components/auth/login-form"
import { AUTH_MESSAGES } from "@/lib/auth-errors"

export const metadata: Metadata = { title: "Вход · Weatherly" }

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // In Next.js 15+ searchParams is a Promise and must be awaited.
  const { error } = await searchParams
  const notice = error === "link" ? AUTH_MESSAGES.invalidLink : null

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-sm">
        <LoginForm notice={notice} />
      </div>
    </main>
  )
}
