// ---------------------------------------------------------------------------
// The shape of one row in the Supabase `favorites` table.
// Must match the SQL in 01-plan/DAY-2-accounts.md, Part B, column by column.
//
// How SQL types arrive in JavaScript:
//   uuid             -> string  (e.g. "3f2a...-...")
//   text             -> string
//   double precision -> number
//   timestamptz      -> string  (ISO date, e.g. "2026-12-09T10:15:00+00:00")
// A column without `not null` in the SQL can come back as null, so its
// type says `| null`. That is why `country` and `created_at` allow null.
// ---------------------------------------------------------------------------

export type Favorite = {
  id: string // uuid, made by the database (gen_random_uuid)
  user_id: string // uuid of the account that saved it (auth.users)
  city_name: string
  country: string | null // e.g. "BG"; nullable in the table
  lat: number
  lon: number
  created_at: string | null // has a default, but no `not null` in the SQL
}

// What the app sends when SAVING a city. The database fills in `id` and
// `created_at` itself. `user_id` must be the logged-in user's own id —
// the RLS insert policy rejects any other value.
export type NewFavorite = Omit<Favorite, "id" | "created_at">

// What the dashboard reads for its favourites list (Day 4). Only the
// columns the page needs: no user_id (the page already knows it is yours)
// and no created_at.
export type SavedFavorite = Pick<Favorite, "id" | "city_name" | "country" | "lat" | "lon">
