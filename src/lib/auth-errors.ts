// Everything the signup and login forms can say when something is wrong.
//
// Two kinds of errors:
// 1. Ones we catch ourselves before asking Supabase (empty field, bad
//    email format, short password, passwords differ).
// 2. Ones Supabase sends back. Supabase answers in English with a stable
//    `code` (e.g. "invalid_credentials"). We never show that English text:
//    we pick the Bulgarian sentence by code.
//
// Every string is copied verbatim from 01-plan/BULGARIAN-COPY.md.

import type { AuthError } from "@supabase/supabase-js"
import { GENERIC_ERROR_MESSAGE } from "@/lib/errors"

export const AUTH_MESSAGES = {
  required: "Това поле е задължително",
  invalidEmail: "Моля, въведете валиден имейл адрес",
  shortPassword: "Паролата трябва да е поне 6 символа",
  passwordsDiffer: "Паролите не съвпадат",
  wrongCredentials: "Грешен имейл или парола",
  emailTaken: "Вече съществува акаунт с този имейл",
  emailNotConfirmed: "Моля, потвърдете имейла си, преди да влезете.",
  tooManyAttempts: "Твърде много опити. Моля, опитайте отново след малко.",
  invalidLink:
    "Линкът за потвърждение е невалиден или е изтекъл. Моля, регистрирайте се отново.",
  generic: GENERIC_ERROR_MESSAGE,
} as const

export const MIN_PASSWORD_LENGTH = 6

// A deliberately simple check: something@something.something, no spaces.
// The real proof an address works is the confirmation email arriving.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | null {
  if (!email.trim()) return AUTH_MESSAGES.required
  if (!EMAIL_PATTERN.test(email.trim())) return AUTH_MESSAGES.invalidEmail
  return null
}

export function validatePassword(password: string): string | null {
  if (!password) return AUTH_MESSAGES.required
  if (password.length < MIN_PASSWORD_LENGTH) return AUTH_MESSAGES.shortPassword
  return null
}

// Supabase error -> Bulgarian sentence. Anything we did not plan for
// becomes the generic message, never raw English.
export function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return AUTH_MESSAGES.wrongCredentials
    case "email_not_confirmed":
      return AUTH_MESSAGES.emailNotConfirmed
    case "user_already_exists":
    case "email_exists":
      return AUTH_MESSAGES.emailTaken
    case "weak_password":
      return AUTH_MESSAGES.shortPassword
    case "email_address_invalid":
    case "validation_failed":
      return AUTH_MESSAGES.invalidEmail
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return AUTH_MESSAGES.tooManyAttempts
  }
  if (error.status === 429) return AUTH_MESSAGES.tooManyAttempts
  return AUTH_MESSAGES.generic
}
