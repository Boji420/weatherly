"use client"

// The save button on the current-weather card. A toggle:
//   not saved -> "☆ Запази"  -> click saves    (addFavorite)
//   saved     -> "★ Запазен" -> click removes  (removeFavorite, same as ×)
//
// While an action is in flight the button is disabled and says
// "Моля, изчакайте…". Whatever the action answers is shown under it.
//
// The server's duplicate check still matters: if the city was saved in
// another tab, this tab still shows "Запази"; clicking it then gets
// "Този град вече е запазен" from the database instead of an error.

import { useState, useTransition } from "react"
import { addFavorite, removeFavorite } from "@/app/dashboard/actions"
import type { CitySearchResult } from "@/types/weather"

type Props = {
  city: CitySearchResult
  // The favourite's database id if this city is saved, otherwise null.
  savedId: string | null
}

export function SaveFavoriteButton({ city, savedId }: Props) {
  const saved = savedId !== null
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  function handleClick() {
    setMessage(null)
    // A transition keeps the button in its "pending" state until the action
    // has finished AND the dashboard has re-rendered with the new list
    // (revalidatePath in the action), so it never flickers back early.
    startTransition(async () => {
      const result = savedId
        ? await removeFavorite(savedId)
        : await addFavorite({
            name: city.name,
            country: city.country,
            lat: city.lat,
            lon: city.lon,
          })
      if (!result.ok) setMessage(result.error)
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        // Says what a click will DO, for screen readers.
        aria-label={saved ? `Премахни ${city.name} от любими` : `Запази ${city.name} в любими`}
        className="flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1.5 text-sm font-medium hover:bg-surface disabled:cursor-wait disabled:opacity-60"
      >
        <StarIcon filled={saved} />
        {isPending ? "Моля, изчакайте…" : saved ? "Запазен" : "Запази"}
      </button>
      {message && (
        <p role="status" className="text-right text-xs">
          {message}
        </p>
      )}
    </div>
  )
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8L10 2.5z" />
    </svg>
  )
}
