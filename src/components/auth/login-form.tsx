"use client"

// The login form. Same pattern as the signup form: check the fields,
// ask Supabase, show a Bulgarian message on failure.

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { AUTH_MESSAGES, authErrorMessage, validateEmail } from "@/lib/auth-errors"
import { useSpotlight } from "@/components/spotlight-border"
import { FormError, PasswordField, SubmitButton, TextField } from "./auth-fields"
import { AuthCard } from "./auth-shell"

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
  const formRef = useRef<HTMLFormElement>(null)
  useSpotlight(formRef)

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
    <AuthCard
      title="Добре дошли отново"
      subtitle="Влезте, за да видите любимите си градове."
      footer={
        <p>
          Нови сте в Weatherly?{" "}
          <Link href="/signup" className="rounded-sm font-medium text-accent underline-offset-4 hover:underline">
            Създайте акаунт
          </Link>
        </p>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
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
    </AuthCard>
  )
}
