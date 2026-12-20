export const PANEL_TABS = [
  { value: "assistant", label: "Assistant", text: "Make lists, tick items and share them in plain words." },
  { value: "activity", label: "Activity", text: "See what other people change in your shared lists." },
  { value: "share", label: "Share", text: "Share a list by email, and tick items together." },
] as const

export type PanelTab = (typeof PANEL_TABS)[number]["value"]

// What HomePage gives to the pages inside it, through <Outlet context>.
export type HomeContext = { openPanel: (tab: PanelTab) => void }
