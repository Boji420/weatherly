import { useEffect, useState } from "react"
import { errorMessageFor, GENERIC_ERROR_MESSAGE } from "@/lib/errors"

// A small React hook: give it one of OUR /api URLs, get back one of three
// states (loading, error, loaded) plus a retry function. The dashboard uses
// it once per data source, and the display components just draw the state.

export type ApiState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; data: T }

// An answer remembers which URL it belongs to. When the URL changes (a new
// city was picked), the old answer no longer matches, so the state is
// "loading" again straight away: no stale weather next to a new city name.
type Answer<T> =
  | { url: string; status: "error"; message: string }
  | { url: string; status: "loaded"; data: T }

export function useApi<T>(url: string): { state: ApiState<T>; retry: () => void } {
  const [answer, setAnswer] = useState<Answer<T> | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // If the city changes mid-request, the old request is cancelled so its
    // answer cannot arrive late and overwrite the new one.
    const controller = new AbortController()

    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal })
        const body: unknown = await response.json()
        if (!response.ok) {
          setAnswer({ url, status: "error", message: errorMessageFor(body) })
          return
        }
        // Our own routes validate the upstream data and guarantee the shape.
        setAnswer({ url, status: "loaded", data: body as T })
      } catch {
        if (controller.signal.aborted) return // cancelled on purpose
        // Wifi off or server unreachable: a readable message, never blank.
        setAnswer({ url, status: "error", message: GENERIC_ERROR_MESSAGE })
      }
    }
    load()

    return () => controller.abort()
  }, [url, attempt])

  let state: ApiState<T>
  if (answer === null || answer.url !== url) state = { status: "loading" }
  else if (answer.status === "error") state = { status: "error", message: answer.message }
  else state = { status: "loaded", data: answer.data }

  function retry() {
    setAnswer(null) // show the loading state at once
    setAttempt((n) => n + 1) // re-runs the effect
  }

  return { state, retry }
}
