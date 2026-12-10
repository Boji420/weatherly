"use client"

// Small building blocks shared by the signup and login forms, so both
// look and behave the same: a labelled text field, a password field with
// a show/hide button, the submit button and the error banner.

import { useId, useState } from "react"
import { SpotlightBorder } from "@/components/spotlight-border"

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

// Spec I3: 44px tall, 8px corners, 16px text (16px stops iOS zooming in
// on focus). No border of its own: the SpotlightBorder around it draws
// the 1px edge in the input-border token (>= 3:1 in both themes), turns
// it accent on focus and foreground on error (.spotlight in globals.css).
const inputClass =
  "relative block h-11 w-full rounded-[8px] bg-background px-3 py-2.5 text-base outline-none disabled:opacity-60"
const labelClass = "text-[14px] font-medium text-foreground/80"

export function TextField(props: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClass}>
        {props.label}
      </label>
      <SpotlightBorder>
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
      </SpotlightBorder>
      <FieldError id={errorId} message={props.error} />
    </div>
  )
}

// Same as TextField, plus a button that switches between dots and text.
export function PasswordField(props: Omit<FieldProps, "type">) {
  const id = useId()
  const errorId = `${id}-error`
  const [visible, setVisible] = useState(false)
  // The show/hide button sits on the label's row (spec I3), but comes
  // AFTER the input in the page's order, so Tab goes password -> button
  // (spec I7). The grid puts it back up on the label's row visually.
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-2">
      <label htmlFor={id} className={labelClass}>
        {props.label}
      </label>
      <SpotlightBorder className="col-span-2 row-start-2">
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
      </SpotlightBorder>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        className="col-start-2 row-start-1 rounded-sm text-[14px] font-medium text-accent underline-offset-4 hover:underline"
      >
        {visible ? "Скрий паролата" : "Покажи паролата"}
      </button>
      <div className="col-span-2">
        <FieldError id={errorId} message={props.error} />
      </div>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null
  return (
    <p id={id} className="text-sm font-medium text-danger">
      {message}
    </p>
  )
}

// While the request is in flight the button is disabled (so a double click
// cannot send two signups) and its text changes to "please wait".
// Spec I4: full width, 44px, accent; .auth-button (globals.css) darkens it
// on hover and presses it down 1px. It gets the spotlight border too.
export function SubmitButton({ label, pending }: { label: string; pending: boolean }) {
  return (
    <SpotlightBorder className="mt-1">
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="auth-button relative block h-11 w-full rounded-[8px] px-4 text-base font-medium text-background disabled:opacity-60 dark:font-semibold"
      >
        {pending ? "Моля, изчакайте…" : label}
      </button>
    </SpotlightBorder>
  )
}

// A form-level error (e.g. wrong password). role="alert" makes screen
// readers announce it the moment it appears.
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="rounded-[8px] border border-danger bg-danger/8 px-3 py-2.5 text-sm font-medium text-danger"
    >
      {message}
    </p>
  )
}
