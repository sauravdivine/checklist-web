import { useState } from "react"

export type Theme = "light" | "dark"
// Style is separate from the theme: solid or frosted glass, each in light or dark.
export type Style = "solid" | "glass"

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Blocked storage: the switch still works, it just isn't remembered.
  }
}

// The script in index.html picks the theme and style before the first paint. This hook reads them and switches them.
export function useTheme() {
  const root = document.documentElement
  const [theme, setTheme] = useState<Theme>(() => (root.classList.contains("dark") ? "dark" : "light"))
  const [style, setStyleState] = useState<Style>(() => (root.classList.contains("glass") ? "glass" : "solid"))

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark"
    root.classList.toggle("dark", next === "dark")
    save("theme", next)
    setTheme(next)
  }

  function setStyle(next: Style) {
    root.classList.toggle("glass", next === "glass")
    save("style", next)
    setStyleState(next)
  }

  return { theme, toggleTheme, style, setStyle }
}
