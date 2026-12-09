"use client"

// Logs the user out. signOut() asks Supabase to end the session and
// deletes the session cookie in this browser; then we go to /login and
// refresh so the server stops rendering logged-in content.

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors"

export function LogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleLogout() {
    setPending(true)
    setFailed(false)
    const { error } = await createClient().auth.signOut()
    if (error) {
      // e.g. no internet. Say so instead of silently staying logged in.
      setPending(false)
      setFailed(true)
      return
    }
    router.replace("/login")
    router.refresh()
  }

  return (
    <>
      {failed && (
        <p role="alert" className="text-sm">
          {GENERIC_ERROR_MESSAGE}
        </p>
      )}
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        aria-busy={pending}
        // The header's outline button: 32px tall, 8px corners (Vantage);
        // in dark mode a dark pill (Cursor).
        className="inline-flex h-8 items-center rounded-sm border border-border-strong px-3 text-[13px] font-semibold transition-colors motion-ui hover:bg-surface disabled:opacity-60 dark:rounded-pill dark:border-border dark:bg-surface-strong"
      >
        {pending ? "Моля, изчакайте…" : "Изход"}
      </button>
    </>
  )
}
