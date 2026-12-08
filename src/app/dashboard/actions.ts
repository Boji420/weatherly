"use server"

// Server actions for favourite cities.
//
// "use server" turns every exported function here into something the
// browser can call, but the code itself only ever runs on the server.
// Next.js gives each function a hidden URL and sends the arguments over
// HTTP. That means: anyone can call these with ANY arguments, not just our
// buttons. So each action checks who is asking and validates its input,
// exactly like a public API endpoint would.
//
// The user is ALWAYS read from the session cookie here, never taken from
// the arguments. See the note on addFavorite.

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import type { NewFavorite } from "@/types/database"

// --- Types -------------------------------------------------------------------

// What the browser sends to save a city. Deliberately no user_id.
export type FavoriteInput = {
  name: string
  country: string
  lat: number
  lon: number
}

// Actions report the outcome instead of throwing, so the UI can show a
// readable message. A thrown error would reach the browser as a generic
// failure with no message we control.
export type ActionResult = { ok: true } | { ok: false; error: string }

// --- Messages (verbatim from BULGARIAN-COPY.md, "Day 4") ---------------------

const ALREADY_SAVED = "Този град вече е запазен"
const SESSION_EXPIRED = "Сесията Ви е изтекла. Моля, влезте отново."
const SAVE_FAILED = "Градът не беше запазен. Опитайте отново."
const REMOVE_FAILED = "Градът не беше премахнат. Опитайте отново."

// Postgres's code for "this would break a unique constraint". The table has
// unique (user_id, city_name, country), so saving the same city twice
// produces exactly this.
const UNIQUE_VIOLATION = "23505"

// --- Input checks ------------------------------------------------------------
// TypeScript types vanish when the code runs, so they cannot protect a
// function that anyone can call over HTTP. These checks run for real.

function isValidCity(value: unknown): value is FavoriteInput {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.name === "string" &&
    v.name.trim().length > 0 &&
    v.name.length <= 100 &&
    typeof v.country === "string" &&
    v.country.length <= 10 &&
    typeof v.lat === "number" &&
    Number.isFinite(v.lat) &&
    v.lat >= -90 && v.lat <= 90 &&
    typeof v.lon === "number" &&
    Number.isFinite(v.lon) &&
    v.lon >= -180 && v.lon <= 180
  )
}

// Our ids are uuids made by the database: 8-4-4-4-12 hex digits.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// --- Actions -----------------------------------------------------------------

// Why no user_id parameter, even though RLS is on:
// RLS only checks that user_id equals the id in the session. If we accepted
// a user_id from the browser and the two ever disagreed, the best case is a
// confusing failure. Worse, any future code path that skips RLS (a database
// function, an admin tool, a policy written slightly wrong) would then
// happily write to someone else's account. Taking the id from the verified
// session means there is nothing to forge: the browser simply has no say in
// whose account it is.
export async function addFavorite(city: unknown): Promise<ActionResult> {
  if (!isValidCity(city)) return { ok: false, error: SAVE_FAILED }

  const supabase = await createClient()
  // getUser() asks Supabase to verify the cookie; getSession() would trust it.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: SESSION_EXPIRED }

  const row: NewFavorite = {
    user_id: user.id,
    city_name: city.name.trim(),
    // Never null: Postgres treats NULLs as all different, so a null country
    // would slip past the unique constraint and allow duplicates.
    country: city.country,
    lat: city.lat,
    lon: city.lon,
  }

  const { error } = await supabase.from("favorites").insert(row)
  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { ok: false, error: ALREADY_SAVED }
    // Log the code for us; the visitor gets a friendly sentence.
    console.error(`[actions/addFavorite] insert failed: ${error.code}`)
    return { ok: false, error: SAVE_FAILED }
  }

  revalidatePath("/dashboard") // re-render the page so the list includes it
  return { ok: true }
}

export async function removeFavorite(id: unknown): Promise<ActionResult> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: REMOVE_FAILED }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: SESSION_EXPIRED }

  // Two locks on the same door: our own user_id filter here, and the RLS
  // delete policy in the database. If someone sends another user's row id,
  // nothing matches and nothing is deleted.
  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    console.error(`[actions/removeFavorite] delete failed: ${error.code}`)
    return { ok: false, error: REMOVE_FAILED }
  }

  // Deleting a row that is already gone (a double click) also lands here:
  // the end state is what the visitor wanted, so it counts as success.
  revalidatePath("/dashboard")
  return { ok: true }
}
