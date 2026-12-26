import { act, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"

import { StickyAddBar } from "@/features/lists/StickyAddBar"

// jsdom draws nothing, so a fake observer says when the marker after the bar is in view.
it("has its background only while the end of the list is out of view (the bar is pinned)", () => {
  let report: (visible: boolean) => void = () => {}
  const disconnect = vi.fn()
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        report = (visible) => callback([{ isIntersecting: visible }])
      }
      observe() {}
      disconnect = disconnect
    },
  )
  const { unmount } = render(<StickyAddBar><input aria-label="Add an item" /></StickyAddBar>)
  const bar = screen.getByLabelText("Add an item").parentElement!

  expect(bar.hasAttribute("data-stuck")).toBe(false)
  act(() => report(false)) // a long list: its end is further down
  expect(bar.hasAttribute("data-stuck")).toBe(true)
  act(() => report(true)) // scrolled to the end: the bar is back in its place
  expect(bar.hasAttribute("data-stuck")).toBe(false)

  unmount()
  expect(disconnect).toHaveBeenCalled()
})
