"use client"

// The login form. Same pattern as the signup form: check the fields,
// ask Supabase, show a Bulgarian message on failure.

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { AUTH_MESSAGES, authErrorMessage, validateEmail } from "@/lib/auth-errors"
import { FormError, PasswordField, SubmitButton, TextField } from "./auth-fields"

// `notice` is a message handed in by the page, e.g. "your confirmation
// link expired". It shows in the error box until the next attempt.
export function LoginForm({ notice }: { notice: string | null }) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(notice)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    // On login we only check the password is not empty. A length rule
    // here would leak a hint about what the real password looks like.
    const eErr = validateEmail(email)
    const pErr = password ? null : AUTH_MESSAGES.required
    setEmailError(eErr)
    setPasswordError(pErr)
    if (eErr || pErr) return

    setPending(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setPending(false)
      setFormError(authErrorMessage(error))
      return
    }

    // Logged in: Supabase has written the session cookie. replace()
    // swaps the URL (so Back does not return to the login form), and
    // refresh() makes the server re-render with the new cookie.
    // We leave the button in its "please wait" state while navigating.
    router.replace("/dashboard")
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Добре дошли отново</h1>
        <p className="text-foreground/70">Влезте, за да видите любимите си градове.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Имейл"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={emailError}
          disabled={pending}
        />
        <PasswordField
          label="Парола"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={passwordError}
          disabled={pending}
        />
        <FormError message={formError} />
        <SubmitButton label="Вход" pending={pending} />
      </form>

      <p className="text-sm text-foreground/70">
        Нямате акаунт?{" "}
        <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
          Регистрирайте се
        </Link>
      </p>
    </div>
  )
}
