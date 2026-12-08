// /signup — a thin server page that centres the (client) signup form.

import type { Metadata } from "next"
import { SignupForm } from "@/components/auth/signup-form"

export const metadata: Metadata = { title: "Регистрация · Weatherly" }

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-sm">
        <SignupForm />
      </div>
    </main>
  )
}
