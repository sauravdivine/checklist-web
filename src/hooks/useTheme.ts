export type Theme = "light" | "dark"

// TODO(owner): the real hook.
// - first value: the choice saved in localStorage, otherwise the system (matchMedia "(prefers-color-scheme: dark)")
// - put the "dark" class on document.documentElement, and save the choice
// - localStorage can throw (private mode), so use try/catch
// For now it is always light and the switch does nothing.
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  return { theme: "light", toggleTheme: () => {} }
}
