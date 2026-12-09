"use client"

// Small building blocks shared by the signup and login forms, so both
// look and behave the same: a labelled text field, a password field with
// a show/hide button, the submit button and the error banner.

import { useId, useState } from "react"

type FieldProps = {
  label: string
  name: string
  type: "email" | "password" | "text"
  autoComplete: string
  value: string
  onChange: (value: string) => void
  error: string | null
  disabled: boolean
}

// border-input-border: the input-edge token, kept at >= 3:1 contrast so
// the field is visible in both themes (see globals.css).
const inputClass =
  "w-full rounded-lg border border-input-border bg-background px-3 py-2.5 text-base " +
  "focus:border-accent disabled:opacity-60 " +
  "aria-[invalid=true]:border-foreground"

export function TextField(props: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {props.label}
      </label>
      <input
        id={id}
        name={props.name}
        type={props.type}
        autoComplete={props.autoComplete}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        disabled={props.disabled}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errorId : undefined}
        className={inputClass}
      />
      <FieldError id={errorId} message={props.error} />
    </div>
  )
}

// Same as TextField, plus a button that switches between dots and text.
export function PasswordField(props: Omit<FieldProps, "type">) {
  const id = useId()
  const errorId = `${id}-error`
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {props.label}
        </label>
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-controls={id}
          className="text-sm text-muted underline-offset-4 hover:underline"
        >
          {visible ? "Скрий паролата" : "Покажи паролата"}
        </button>
      </div>
      <input
        id={id}
        name={props.name}
        type={visible ? "text" : "password"}
        autoComplete={props.autoComplete}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        disabled={props.disabled}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errorId : undefined}
        className={inputClass}
      />
      <FieldError id={errorId} message={props.error} />
    </div>
  )
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null
  return (
    <p id={id} className="text-sm font-medium">
      {message}
    </p>
  )
}

// While the request is in flight the button is disabled (so a double click
// cannot send two signups) and its text changes to "please wait".
export function SubmitButton({ label, pending }: { label: string; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background disabled:opacity-60"
    >
      {pending ? "Моля, изчакайте…" : label}
    </button>
  )
}

// A form-level error (e.g. wrong password). role="alert" makes screen
// readers announce it the moment it appears.
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="rounded-lg border border-border-strong bg-surface px-3 py-2.5 text-sm"
    >
      {message}
    </p>
  )
}
