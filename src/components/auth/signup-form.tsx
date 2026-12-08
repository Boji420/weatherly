"use client"

// The registration form. Runs in the browser because it reacts to typing
// and clicks, and talks to Supabase with the BROWSER client.

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import {
  AUTH_MESSAGES,
  authErrorMessage,
  validateEmail,
  validatePassword,
} from "@/lib/auth-errors"
import { FormError, PasswordField, SubmitButton, TextField } from "./auth-fields"

type FieldErrors = {
  email: string | null
  password: string | null
  confirm: string | null
}

const NO_ERRORS: FieldErrors = { email: null, password: null, confirm: null }

export function SignupForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(NO_ERRORS)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  // Once set, we swap the whole form for the "check your email" screen.
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    // 1. Check the fields ourselves first: instant feedback, and no
    //    pointless request to Supabase.
    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: !confirm
        ? AUTH_MESSAGES.required
        : confirm !== password
          ? AUTH_MESSAGES.passwordsDiffer
          : null,
    }
    setFieldErrors(errors)
    if (errors.email || errors.password || errors.confirm) return

    // 2. Ask Supabase to create the account.
    setPending(true)
    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // Where the confirmation link should send the user back to. Built
        // from the address the app is running on RIGHT NOW, so it is
        // localhost in development and the Vercel URL in production.
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    })
    setPending(false)

    if (error) {
      setFormError(authErrorMessage(error))
      return
    }

    // 3. The "already registered" trap. With email confirmation ON,
    //    Supabase does NOT return an error for an existing email — that
    //    would let anyone test which emails have accounts. Instead it
    //    returns a fake user with an empty `identities` list. That empty
    //    list is the documented signal that the email is taken.
    if (data.user && data.user.identities?.length === 0) {
      setFormError(AUTH_MESSAGES.emailTaken)
      return
    }

    // 4. Success. The user is NOT logged in yet — they must click the
    //    link in the email first. So we say exactly that.
    setSentTo(email.trim())
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-3" role="status">
        <h1 className="text-2xl font-semibold tracking-tight">Проверете имейла си</h1>
        <p className="text-foreground/70">
          Изпратихме линк за потвърждение на{" "}
          <span className="font-medium text-foreground">{sentTo}</span>. Отворете го, за да
          активирате акаунта си.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Създайте акаунт</h1>
        <p className="text-foreground/70">
          Запазвайте любимите си градове и ги намирайте при всяко влизане.
        </p>
      </div>

      {/* noValidate: turn off the browser's own English pop-ups so our
          Bulgarian messages are the only ones shown. */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Имейл"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={fieldErrors.email}
          disabled={pending}
        />
        <PasswordField
          label="Парола"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
          disabled={pending}
        />
        <PasswordField
          label="Потвърдете паролата"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={fieldErrors.confirm}
          disabled={pending}
        />
        <FormError message={formError} />
        <SubmitButton label="Създайте акаунт" pending={pending} />
      </form>

      <p className="text-sm text-foreground/70">
        Вече имате акаунт?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Влезте
        </Link>
      </p>
    </div>
  )
}
