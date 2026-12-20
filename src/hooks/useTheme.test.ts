import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import html from "../../index.html?raw"
import { useTheme } from "@/hooks/useTheme"

// The start-up script lives in index.html, so run the real one from there.
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
if (!script) throw new Error("No theme script in index.html")

function startPage({ systemDark }: { systemDark: boolean }) {
  vi.stubGlobal("matchMedia", () => ({ matches: systemDark }))
  new Function(script!)()
}

const pageIsDark = () => document.documentElement.classList.contains("dark")

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove("dark")
})

describe("theme at start", () => {
  it.each([true, false])("follows the system when nothing is saved (dark: %s)", (systemDark) => {
    startPage({ systemDark })
    expect(pageIsDark()).toBe(systemDark)
  })

  it.each([
    { saved: "light", systemDark: true },
    { saved: "dark", systemDark: false },
  ])("a saved $saved beats the system", ({ saved, systemDark }) => {
    localStorage.setItem("theme", saved)
    startPage({ systemDark })
    expect(pageIsDark()).toBe(saved === "dark")
  })
})

describe("useTheme", () => {
  it("switches to dark and back, and saves each choice", () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe("light")

    act(() => result.current.toggleTheme())
    expect([result.current.theme, pageIsDark(), localStorage.getItem("theme")]).toEqual(["dark", true, "dark"])

    act(() => result.current.toggleTheme())
    expect([result.current.theme, pageIsDark(), localStorage.getItem("theme")]).toEqual(["light", false, "light"])
  })

  it("starts with the theme the page already has", () => {
    document.documentElement.classList.add("dark")
    expect(renderHook(() => useTheme()).result.current.theme).toBe("dark")
  })

  it("still works when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked")
    }
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked })
    startPage({ systemDark: true })
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe("dark")

    act(() => result.current.toggleTheme())
    expect([result.current.theme, pageIsDark()]).toEqual(["light", false])
  })
})
