import { useRef, useState } from "react"
import { Sparkles } from "lucide-react"
import { flushSync } from "react-dom"
import { Outlet, useLocation, useMatch } from "react-router"

import { MobileMenu } from "@/components/MobileMenu"
import { SideMenu } from "@/components/SideMenu"
import { AssistantDrawer } from "@/features/panel/AssistantDrawer"
import type { LayoutContext, PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"

// The frame around every signed-in page: side menu, top bar and assistant. <Outlet> is the page.
// Design: design/home-o3*.dc.html. From 768px the frame fills the screen and only the page scrolls.
// On home the assistant is a drawer. Next to an open list it is a tab of the right panel.
export function AppLayout() {
  const onHome = useMatch("/") !== null
  const { key: pageKey } = useLocation()
  // The page the drawer was opened on, so going to another page closes it.
  const [drawerPage, setDrawerPage] = useState<string | null>(null)
  const [tab, setTab] = useState<PanelTab | null>("assistant") // null: the panel is closed
  const [pageArea, setPageArea] = useState<HTMLElement | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const assistantButtonRef = useRef<HTMLButtonElement>(null)

  const drawerOpen = onHome && drawerPage === pageKey
  const assistantOpen = onHome ? drawerOpen : tab === "assistant"

  function openPanel(next: PanelTab) {
    flushSync(() => setTab(next)) // the panel must exist before we can scroll to it
    panelRef.current?.scrollIntoView({ block: "nearest" }) // below 1280px it sits under the list
  }

  function openAssistant() {
    if (onHome) setDrawerPage(pageKey)
    else openPanel("assistant")
  }

  function closeAssistant() {
    if (onHome) setDrawerPage(null)
    else setTab(null)
  }

  const menu = { onHome, assistantActive: drawerOpen, onOpenAssistant: openAssistant }

  return (
    <div className="flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:h-screen md:p-8">
      <div className="flex w-full flex-col overflow-hidden rounded-panel bg-background shadow-panel md:flex-row">
        <MobileMenu {...menu} />
        <div className="w-60 flex-none overflow-y-auto border-r max-md:hidden">
          <SideMenu {...menu} />
        </div>
        <div ref={setPageArea} className="relative min-w-0 flex-1">
          <div className="flex h-full flex-col [scrollbar-width:thin] md:overflow-y-auto xl:flex-row xl:overflow-hidden">
            <main className="flex min-w-0 flex-none flex-col gap-4.5 p-5 max-xl:grow md:px-8 md:py-6 xl:flex-1 xl:overflow-y-auto [scrollbar-width:thin]">
              <div className="flex justify-end">
                <button
                  type="button"
                  ref={assistantButtonRef}
                  aria-expanded={assistantOpen}
                  onClick={assistantOpen ? closeAssistant : openAssistant}
                  className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${assistantOpen ? "bg-ink text-ink-foreground" : "bg-tile-lavender"}`}
                >
                  <Sparkles aria-hidden="true" className="size-4.5" />
                  Assistant
                </button>
              </div>
              <Outlet context={{ openPanel } satisfies LayoutContext} />
            </main>
            {!onHome && tab && (
              <aside
                ref={panelRef}
                aria-label="List panel"
                className="flex-none border-t [scrollbar-width:thin] xl:w-90 xl:overflow-y-auto xl:border-t-0 xl:border-l"
              >
                <RightPanel tab={tab} onTabChange={setTab} />
              </aside>
            )}
          </div>
          <AssistantDrawer
            open={drawerOpen}
            onClose={closeAssistant}
            container={pageArea}
            returnFocusTo={assistantButtonRef}
          />
        </div>
      </div>
    </div>
  )
}
