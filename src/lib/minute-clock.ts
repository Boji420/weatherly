// A clock React can subscribe to that "ticks" exactly at the start of
// every minute. Used with useSyncExternalStore by the parts of the page
// that show a time to the minute (city clocks, "преди N мин.").
//
// serverMinute returns null: on the server, and in the browser's first
// pass, there is no time yet. The components show a fixed-width blank
// until the browser fills it in, so server and browser HTML always match
// (build spec Part F, item 5).

export function subscribeToMinutes(onTick: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    onTick()
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  return () => clearTimeout(timer)
}

// Minutes since 1 Jan 1970, a whole number: changes once a minute.
export const currentMinute = (): number => Math.floor(Date.now() / 60_000)

export const serverMinute = (): null => null
