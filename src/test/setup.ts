import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// jsdom has no navigator.locks. One test runs in one "tab", so just run the callback.
Object.defineProperty(navigator, "locks", {
  value: { request: (_name: string, callback: () => unknown) => callback() },
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
