import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Outlet, useLocation, useMatch } from "react-router"

import { MobileMenu } from "@/components/MobileMenu"
import { SideMenu } from "@/components/SideMenu"
import { TopBar } from "@/components/TopBar"
import { useAssistantChat } from "@/features/assistant/useAssistantChat"
import { useLiveUpdates } from "@/features/live/useLiveUpdates"
import { AssistantDrawer } from "@/features/panel/AssistantDrawer"
import { ListFlyout } from "@/features/panel/ListFlyout"
import { HOME_TABS, type LayoutContext, type PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"
import { useMediaQuery } from "@/hooks/useMediaQuery"

// The frame around every signed-in page: side menu, top bar and assistant. <Outlet> is the page.
// Design: design/home-o3*.dc.html. From 768px the frame fills the screen and only the page scrolls.
// From 1280px a panel is always on the right (D68). Next to a list: Assistant, Activity and People, opening on
// People. On every other page (home, Shared with me): Assistant and Activity, and it cannot be closed.
// Below 1280px the panel slides in from the right, over the page (D72): a list's panel with its three tabs, closed
// until Assistant or Share opens it, and on the other pages the assistant drawer.
// Below 992px the side menu shows icons only, and below 768px it is the phone menu at the top.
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
  // On a wide screen every list opens with People; below 1280px the panel starts closed, so the list has the room.
  // A tab picked on a list holds until you go to another list.
  // null: the panel is closed. Kept with the path it was picked on, like the drawer, so no effect has to reset it.
  const [listTab, setListTab] = useState<{ path: string; tab: PanelTab | null } | null>(null)
  const tab = listTab?.path === pathname ? listTab.tab : wide ? "people" : null
  const [pageArea, setPageArea] = useState<HTMLElement | null>(null)
  const opener = useRef<HTMLElement | null>(null) // where the focus goes back to when the list's flyout closes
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
    const focused = document.activeElement
    opener.current = focused instanceof HTMLElement && focused !== document.body ? focused : assistantButtonRef.current
    flushSync(() => setTab(next)) // the panel must exist before openAssistant can put the cursor in it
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

  // overflow-clip, not overflow-hidden: both cut the content at the round corners, but "hidden" makes the panel a
  // scroll box, and on a phone (where the whole page scrolls) that kept the list's add box from sticking (D73).
  return (
    <div className="app-stage flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:h-screen md:p-8">
      <div className="flex w-full flex-col app-panel overflow-clip rounded-panel bg-background shadow-panel md:flex-row">
        <MobileMenu {...menu} />
        <div className="w-60 flex-none overflow-y-auto border-r max-lg:w-19 max-md:hidden [scrollbar-width:none]">
          <SideMenu {...menu} rail />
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
            {onList && wide && tab && (
              <aside aria-label="List panel" className="w-90 flex-none overflow-y-auto border-l [scrollbar-width:thin]">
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
          {onList && !wide && (
            <ListFlyout
              tab={tab}
              onTabChange={setTab}
              onClose={closeAssistant}
              container={pageArea}
              returnFocusTo={opener}
              chat={chat}
              chatInputRef={chatInputRef}
            />
          )}
        </div>
      </div>
    </div>
  )
}
