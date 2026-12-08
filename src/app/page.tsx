// Home page. TEMPORARY until the landing page on Day 5: the Day 1 weather
// search, plus links to sign up and log in so the auth flow is testable.

import Link from "next/link"
import { WeatherSearchTest } from "@/components/weather-search-test"

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">Weatherly</h1>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link href="/signup" className="font-medium underline underline-offset-4">
          Създайте безплатен акаунт
        </Link>
        <Link href="/login" className="font-medium underline underline-offset-4">
          Вход
        </Link>
      </nav>
      <WeatherSearchTest />
    </main>
  )
}
