import { useSyncExternalStore } from "react"

// True while the media query matches, and re-renders when that changes (a window resized, a tablet turned).
// useSyncExternalStore: the browser owns this value, React only reads it. No state copy that could lag behind.
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      if (!window.matchMedia) return () => {}
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia?.(query).matches ?? false, // jsdom has no matchMedia: tests get the narrow layout
  )
}
