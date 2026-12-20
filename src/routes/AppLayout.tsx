import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Outlet, useLocation, useMatch } from "react-router"

import { MobileMenu } from "@/components/MobileMenu"
import { SideMenu } from "@/components/SideMenu"
import { TopBar } from "@/components/TopBar"
import { AssistantDrawer } from "@/features/panel/AssistantDrawer"
import type { LayoutContext, PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"
import { TodayPanel } from "@/features/today/TodayPanel"

// The frame around every signed-in page: side menu, top bar and assistant. <Outlet> is the page.
// Design: design/home-o3*.dc.html. From 768px the frame fills the screen and only the page scrolls.
// On home the assistant is a drawer, and from 1536px the Today panel is on the right. Next to an open list it is a tab of the right panel.
export function AppLayout() {
  const onHome = useMatch("/") !== null
  const { key: pageKey } = useLocation()
  // The page the drawer was opened on, so going to another page closes it.
  const [drawerPage, setDrawerPage] = useState<string | null>(null)
  const [tab, setTab] = useState<PanelTab | null>("assistant") // null: the panel is closed
  const [pageArea, setPageArea] = useState<HTMLElement | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const assistantButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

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
    <div className="app-stage flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:h-screen md:p-8">
      <div className="flex w-full flex-col app-panel overflow-hidden rounded-panel bg-background shadow-panel md:flex-row">
        <MobileMenu {...menu} />
        <div className="w-60 flex-none overflow-y-auto border-r max-md:hidden">
          <SideMenu {...menu} />
        </div>
        <div ref={setPageArea} className="relative min-w-0 flex-1">
          <div className="flex h-full flex-col [scrollbar-width:thin] md:overflow-y-auto xl:flex-row xl:overflow-hidden">
            <main className="flex min-w-0 flex-none flex-col p-5 max-xl:grow md:px-8 md:py-6 2xl:px-10 2xl:py-7 xl:flex-1 xl:overflow-y-auto [scrollbar-width:thin]">
              {/* On very wide screens the page stays readable: at most 1040px, in the middle. */}
              <div className="mx-auto flex w-full max-w-260 grow flex-col gap-4.5">
                <TopBar
                  assistantOpen={assistantOpen}
                  onToggleAssistant={assistantOpen ? closeAssistant : openAssistant}
                  assistantButtonRef={assistantButtonRef}
                  searchRef={searchRef}
                />
                <Outlet context={{ openPanel, focusSearch: () => searchRef.current?.focus() } satisfies LayoutContext} />
              </div>
            </main>
            {onHome && (
              <aside
                aria-label="Today"
                className="w-100 flex-none overflow-y-auto border-l bg-muted/30 [scrollbar-width:thin] max-2xl:hidden"
              >
                <TodayPanel />
              </aside>
            )}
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
