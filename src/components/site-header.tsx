// The header shown on logged-in pages: the product name on the left,
// who is logged in and the logout button on the right.
// A server component: it receives the email from the page, which got it
// from supabase.auth.getUser() on the server.

import Link from "next/link"
import { LogoutButton } from "./logout-button"

export function SiteHeader({ email }: { email: string }) {
  return (
    <header className="border-b border-foreground/10">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="font-semibold tracking-tight">
          Weatherly
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <p className="hidden truncate text-sm text-foreground/70 sm:block">
            Влезли сте като {email}
          </p>
          <LogoutButton />
        </div>
      </div>
    </header>
  )
}
