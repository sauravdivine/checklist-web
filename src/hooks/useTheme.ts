import { useState } from "react"

export type Theme = "light" | "dark"

// The script in index.html picks the theme before the first paint. This hook reads it and switches it.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  )

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark"
    document.documentElement.classList.toggle("dark", next === "dark")
    try {
      localStorage.setItem("theme", next)
    } catch {
      // Blocked storage: the switch still works, it just isn't remembered.
    }
    setTheme(next)
  }

  return { theme, toggleTheme }
}
