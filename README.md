# Weatherly

Weatherly is a weather web app with a Bulgarian interface. Search any city
in the world and see its current weather, a 24-hour and 5-day forecast, air
quality and a live weather map. Create an account to save your cities.

**Live:** https://weatherly-topaz-psi.vercel.app

## Features

- City search with suggestions as you type (from 3 letters), any city or village worldwide
- Current weather: temperature, "feels like", condition, humidity, wind (speed and direction) and pressure, on a sky that matches the weather and the city's day or night
- A short forecast sentence, e.g. when rain is expected and how likely it is
- 3-hourly forecast for the next 24 hours, with precipitation chance
- 5-day forecast with daily low/high range bars
- Air quality: index, PM2.5 and PM10, and a PM2.5 forecast curve
- Wind compass, sunrise/sunset and moon phase, visibility, cloud cover and dew point
- Interactive weather map (Ventusky embed)
- Accounts with email confirmation; saved cities are stored per account and available on any device
- Light and dark theme
- Times and dates in each city's own time zone
- Responsive layout for phone, tablet and desktop; respects "reduce motion"

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5.1 (App Router) |
| Language | TypeScript 5 |
| UI | React 19.3.1 |
| Styling | Tailwind CSS 4.3.3 (CSS-based config in `src/app/globals.css`) |
| Database and auth | Supabase (PostgreSQL), `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120 |
| Weather data | OpenWeatherMap free tier (current weather, 5-day/3-hour forecast, air pollution) |
| City search | Open-Meteo geocoding API |
| Theme | next-themes 0.4.6 |
| Motion | GSAP 3.15.1 + ScrollTrigger and Lenis 1.3.30 (landing page), Number Flow 0.6.2 (rolling digits) |
| Globe | cobe 2.0.1 |
| Hosting | Vercel |

## Run it locally

You need Node.js 20.9 or newer, a free OpenWeatherMap account and a free
Supabase project.

```bash
git clone https://github.com/Boji420/weatherly.git
cd weatherly
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to get it |
|---|---|
| `OPENWEATHER_API_KEY` | openweathermap.org → sign in → **My API keys**. A new key can take a little while to become active. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → your project → **Project Settings → API** → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → the **anon** / public key. Never use the `service_role` key here. |

Then set up the database (next section) and start the dev server:

```bash
npm run dev
```

Open http://localhost:3000.

`.env.local` is ignored by git. Never commit it.

## Supabase setup

1. **Create the table.** Supabase dashboard → **SQL Editor** → New query →
   paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → Run.
   This creates the `favorites` table, turns on Row Level Security and adds
   the three policies.
2. **Email confirmation on.** **Authentication → Sign In / Providers → Email**:
   make sure **Confirm email** is enabled.
3. **Redirect URLs.** **Authentication → URL Configuration**:
   - Site URL: your production URL, e.g. `https://your-app.vercel.app`
   - Redirect URLs: `https://your-app.vercel.app/**` and `http://localhost:3000/**`
4. **Confirmation email template.** **Authentication → Emails → Templates →
   Confirm sign up**: the link must go to the app's confirm route:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your account</a>
   ```

   On new free projects Supabase only lets you edit templates after you
   connect your own SMTP sender (**Authentication → Emails → SMTP Settings**).
   The built-in sender is also limited to a few emails per hour.

## Deploy to Vercel

1. Import the GitHub repository in Vercel (framework preset: Next.js).
2. Add the three environment variables from `.env.local` in **Project
   Settings → Environment Variables**. Write `OPENWEATHER_API_KEY` exactly
   like that, **without** a `NEXT_PUBLIC_` prefix: the prefix would copy the
   key into the JavaScript sent to every visitor.
3. Deploy. Then put the Vercel URL into Supabase's Site URL and Redirect
   URLs (see above).

Every push to the main branch redeploys.

## Architecture in short

- **The weather API key stays on the server.** The browser never calls
  OpenWeatherMap. It calls our own route handlers (`/api/weather`,
  `/api/forecast`, `/api/air`, `/api/geocode`), which read
  `OPENWEATHER_API_KEY` on the server, call the upstream API, and return a
  smaller, typed response. Upstream errors are mapped to our own messages;
  for example an invalid key becomes a generic "misconfigured" error, never
  the upstream text.
- **Caching protects the free quota.** Weather, forecast and air quality
  are cached for 10 minutes (`fetch` with `next: { revalidate: 600 }`),
  geocoding for 24 hours. All visitors share the cache.
- **Freshness guard.** The cache can hand out one old copy after it
  expires (stale-while-revalidate). So every cached answer is checked: if
  the current reading is more than 60 minutes old, or the forecast's first
  slot is more than 3 hours in the past, it is fetched again with
  `cache: "no-store"`.
- **Sessions: `src/proxy.ts` + `getUser()`.** In Next.js 16 the request
  interceptor is `proxy.ts` (formerly `middleware.ts`). It refreshes the
  Supabase session cookie and redirects logged-out visitors away from
  `/dashboard`. On the server, identity is always checked with
  `supabase.auth.getUser()`, which verifies the token with Supabase, never
  `getSession()`, which would trust the cookie as-is. The dashboard page
  checks the user again itself.
- **Row Level Security.** The browser talks to Supabase with the public
  anon key, so the database enforces the rules: every policy on
  `favorites` requires `auth.uid() = user_id`, so a user can only read,
  add or delete their own saved cities. The `service_role` key is not
  used anywhere in this project.
- **Email confirmation** links land on `/auth/confirm`, which verifies the
  one-time token with Supabase and logs the user in.

## Credits

- Weather and air-quality data: [OpenWeatherMap](https://openweathermap.org)
- City search: [Open-Meteo Geocoding API](https://open-meteo.com) (free for non-commercial use)
- Weather map: [Ventusky](https://www.ventusky.com) embed
- Weather icons: [Meteocons](https://github.com/basmilius/weather-icons) by Bas Milius, MIT licence (`public/icons/meteocons/LICENSE`)
- Globe: [cobe](https://github.com/shuding/cobe), MIT licence
- Fonts: [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), SIL Open Font License 1.1, loaded with `next/font`
