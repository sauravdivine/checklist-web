import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Outlet, useLocation, useMatch } from "react-router"

import { MobileMenu } from "@/components/MobileMenu"
import { SideMenu } from "@/components/SideMenu"
import { TopBar } from "@/components/TopBar"
import { useAssistantChat } from "@/features/assistant/useAssistantChat"
import { useLiveUpdates } from "@/features/live/useLiveUpdates"
import { AssistantDrawer } from "@/features/panel/AssistantDrawer"
import { HOME_TABS, type LayoutContext, type PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"
import { useMediaQuery } from "@/hooks/useMediaQuery"

// The frame around every signed-in page: side menu, top bar and assistant. <Outlet> is the page.
// Design: design/home-o3*.dc.html. From 768px the frame fills the screen and only the page scrolls.
// From 1280px a panel is always on the right (D68). Next to a list: Assistant, Activity and People, opening on
// People. On every other page (home, Shared with me): Assistant and Activity, and it cannot be closed.
// Below 1280px the list's panel sits under the list, and on the other pages the assistant is a drawer.
export function AppLayout() {
  useLiveUpdates() // here because the layout lives exactly as long as someone is signed in
  const chat = useAssistantChat() // here so the drawer and the list tab share one chat, kept between pages
  const onHome = useMatch("/") !== null
  const onList = useMatch("/lists/:listId") !== null
  const wide = useMediaQuery("(min-width: 1280px)") // Tailwind's xl
  const { key: pageKey, pathname } = useLocation()
  // The page the drawer was opened on, so going to another page closes it.
  const [drawerPage, setDrawerPage] = useState<string | null>(null)
  const [homeTab, setHomeTab] = useState<PanelTab>("assistant")
  // Every list opens with People. A tab picked on a list holds until you go to another list.
  // null: the panel is closed. Kept with the path it was picked on, like the drawer, so no effect has to reset it.
  const [listTab, setListTab] = useState<{ path: string; tab: PanelTab | null } | null>(null)
  const tab = listTab?.path === pathname ? listTab.tab : "people"
  const [pageArea, setPageArea] = useState<HTMLElement | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const assistantButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const chatInputRef = useRef<HTMLTextAreaElement>(null)

  const homePanel = !onList && wide // always there, so the assistant button only goes to it
  const drawerOpen = !onList && !wide && drawerPage === pageKey
  const assistantOpen = onList ? tab === "assistant" : homePanel ? homeTab === "assistant" : drawerOpen

  function setTab(next: PanelTab | null) {
    setListTab({ path: pathname, tab: next })
  }

  function openPanel(next: PanelTab) {
    flushSync(() => setTab(next)) // the panel must exist before we can scroll to it
    panelRef.current?.scrollIntoView({ block: "nearest" }) // below 1280px it sits under the list
  }

  function openAssistant() {
    if (onList) openPanel("assistant")
    else if (homePanel) flushSync(() => setHomeTab("assistant"))
    else return setDrawerPage(pageKey) // the drawer puts the cursor in the box itself
    chatInputRef.current?.focus()
  }

  function closeAssistant() {
    if (onList) setTab(null)
    else setDrawerPage(null)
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
                  onToggleAssistant={assistantOpen && !homePanel ? closeAssistant : openAssistant}
                  assistantButtonRef={assistantButtonRef}
                  searchRef={searchRef}
                />
                <Outlet context={{ openPanel, openAssistant } satisfies LayoutContext} />
              </div>
            </main>
            {homePanel && (
              <aside
                aria-label="Assistant and activity"
                className="w-90 flex-none overflow-y-auto border-l [scrollbar-width:thin]"
              >
                <RightPanel tabs={HOME_TABS} tab={homeTab} onTabChange={setHomeTab} chat={chat} chatInputRef={chatInputRef} />
              </aside>
            )}
            {onList && tab && (
              <aside
                ref={panelRef}
                aria-label="List panel"
                className="flex-none border-t [scrollbar-width:thin] xl:w-90 xl:overflow-y-auto xl:border-t-0 xl:border-l"
              >
                <RightPanel tab={tab} onTabChange={setTab} chat={chat} chatInputRef={chatInputRef} />
              </aside>
            )}
          </div>
          <AssistantDrawer
            open={drawerOpen}
            onClose={closeAssistant}
            container={pageArea}
            returnFocusTo={assistantButtonRef}
            chat={chat}
          />
        </div>
      </div>
    </div>
  )
}
