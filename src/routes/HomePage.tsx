import { useRef, useState } from "react"
import { Plus } from "lucide-react"
import { Outlet } from "react-router"

import { SideMenu } from "@/components/SideMenu"
import { AccountMenu } from "@/features/auth/AccountMenu"
import { useAuth } from "@/features/auth/auth-context"
import { ListCards } from "@/features/lists/ListCards"
import { NewListDialog } from "@/features/lists/NewListDialog"
import type { HomeContext, PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"

// The whole home layout. <Outlet> is the open list. Design: design/Colorful.dc.html
// Phone: one column, the lists first. Tablet: menu and lists, panel below. From 1280px: three columns.
export function HomePage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<PanelTab>("assistant")
  const panelRef = useRef<HTMLElement>(null)

  function openPanel(next: PanelTab) {
    setTab(next)
    panelRef.current?.scrollIntoView({ block: "nearest" }) // on a phone the panel is far below
  }

  return (
    <div className="flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:p-8">
      <div className="grid w-full grid-cols-1 content-start overflow-hidden rounded-panel bg-background shadow-panel md:grid-cols-[240px_minmax(0,1fr)] md:content-stretch xl:grid-cols-[240px_minmax(0,1fr)_380px]">
        <main className="flex min-w-0 flex-col gap-5.5 p-5 md:order-2 md:px-8 md:py-7">
          <header className="flex items-center justify-between gap-4">
            <h1 className="min-w-0 text-2xl/[1.2] wrap-anywhere sm:text-3xl/[1.2]">
              <span className="block font-semibold">Hello {user?.name}!</span>
              <span className="block font-extrabold text-orange-text">Your lists today</span>
            </h1>
            <div className="flex flex-none items-center gap-2.5 sm:gap-3.5">
              <NewListDialog>
                <button
                  type="button"
                  aria-label="New list"
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-ink text-ink-foreground outline-none hover:bg-ink/90 focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-14"
                >
                  <Plus aria-hidden="true" className="size-6" />
                </button>
              </NewListDialog>
              <AccountMenu />
            </div>
          </header>
          <ListCards />
          <Outlet context={{ openPanel } satisfies HomeContext} />
        </main>
        <div className="border-t md:order-1 md:border-t-0 md:border-r">
          <SideMenu onOpenAssistant={() => openPanel("assistant")} />
        </div>
        <aside
          ref={panelRef}
          aria-label="Panel"
          className="border-t md:order-3 md:col-span-2 xl:col-span-1 xl:border-t-0 xl:border-l"
        >
          <RightPanel tab={tab} onTabChange={setTab} />
        </aside>
      </div>
    </div>
  )
}
