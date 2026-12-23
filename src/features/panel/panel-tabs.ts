export const PANEL_TABS = [
  { value: "assistant", label: "Assistant", text: "Make lists, tick items and share them in plain words." },
  { value: "activity", label: "Activity", text: "See what other people change in your shared lists." },
  { value: "people", label: "People", text: "Share a list by email, and tick items together." },
] as const

export type PanelTab = (typeof PANEL_TABS)[number]["value"]

// Home and Shared with me have no list to share, so no People tab.
export const HOME_TABS = PANEL_TABS.filter((tab) => tab.value !== "people")

// What AppLayout gives to the pages inside it, through <Outlet context>.
export type LayoutContext = { openPanel: (tab: PanelTab) => void; openAssistant: () => void }
