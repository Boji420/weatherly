// GET /auth/confirm?token_hash=...&type=email
//
// The link in the confirmation email lands here. This is the moment a
// registered-but-unconfirmed person becomes logged in:
//
// 1. Read the one-time token Supabase put in the link.
// 2. Send it back to Supabase with verifyOtp(). Supabase checks it is
//    real, unused and not expired, marks the email as confirmed, and
//    returns a session.
// 3. The server client writes that session into cookies on our response.
// 4. Redirect to /dashboard — already logged in.
//
// On any failure we redirect to /login?error=link, and the login page
// shows the Bulgarian "invalid or expired link" message. We pass a short
// code, never the message itself, so nobody can put their own text on
// our page through the URL.
//
// src/proxy.ts skips /auth/... on purpose: this route manages the
// session itself. Route handlers are allowed to write cookies.

import type { EmailOtpType } from "@supabase/supabase-js"
import { redirect } from "next/navigation"
import type { NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

// The only link types this app sends. Anything else is rejected.
const ACCEPTED_TYPES: readonly EmailOtpType[] = ["email", "signup"]

function isAcceptedType(value: string | null): value is EmailOtpType {
  return value !== null && ACCEPTED_TYPES.includes(value)
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const tokenHash = params.get("token_hash")
  const type = params.get("type")

  if (tokenHash && isAcceptedType(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) {
      redirect("/dashboard")
    }
  }

  // Missing token, unknown type, already used, or expired.
  redirect("/login?error=link")
}
