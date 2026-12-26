import { useEffect, useRef, useState, type ReactNode } from "react"

// The add box at the end of a list. On a long list it sticks to the bottom of the screen and the items scroll under
// it (D73). Only then does it get a background: a gradient from the page colour to clear, with no edge, so the
// items fade out behind the box. Where the list ends above the box, nothing is under it and there is no background.
//
// Whether it is stuck: a 1px marker sits right after the bar. While the bar is pinned, the end of the list (and the
// marker) is further down, out of view. The observer watches the screen and every scroll box around the marker, so
// it works for the page area, <main> from 1280px, and the whole page on a phone.
export function StickyAddBar({ children }: { children: ReactNode }) {
  const markerRef = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const marker = markerRef.current
    if (!marker || typeof IntersectionObserver === "undefined") return // jsdom has none: never stuck in tests
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting))
    observer.observe(marker)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {/* The negative margin takes the place of the page's bottom padding, so a short list looks the same as before.
          From 1280px <main> itself scrolls, and a sticky box stops at the scroller's padding, so -bottom pulls it
          down onto the edge. The gradient is on ::before, so it can fade in and out with opacity; it reaches into the
          page's side padding (-inset-x), so in frosted glass it has no edges at the sides of the list. */}
      <div
        data-stuck={stuck || undefined}
        className="add-bar sticky bottom-0 z-10 -mb-5 pt-3 pb-5 before:pointer-events-none before:absolute before:-inset-x-5 before:-top-8 before:bottom-0 before:-z-10 before:bg-linear-to-t before:from-background before:from-60% before:to-transparent before:opacity-0 before:transition-opacity before:duration-200 data-stuck:before:opacity-100 md:-mb-6 md:pb-6 md:before:-inset-x-8 xl:-bottom-6 2xl:before:-inset-x-10 2xl:-bottom-7 2xl:-mb-7 2xl:pb-7"
      >
        {children}
      </div>
      {/* -mt-4.5 cancels the list page's gap-4.5, -mb-px its own height: the page does not grow. */}
      <div ref={markerRef} aria-hidden="true" className="-mt-4.5 -mb-px h-px" />
    </>
  )
}
