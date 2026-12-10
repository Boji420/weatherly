"use client"

import { useSyncExternalStore } from "react"

// True while a CSS media query matches, e.g. "(min-width: 1024px)", and it
// updates when the window is resized. useSyncExternalStore is React's
// built-in way to read a value that lives outside React (here: the
// browser's matchMedia).
//
// On the server there is no window. We answer `serverValue` there
// (default true = "desktop"), so the first HTML never hides the desktop
// sidebar; the browser corrects it on its first render.
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}
