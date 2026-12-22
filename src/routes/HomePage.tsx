import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { ListsOverview } from "@/features/lists/ListsOverview"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useLists } from "@/features/lists/queries"
import { useListSearch } from "@/features/lists/useListSearch"

// "/": every list. Design: design/home-o3.dc.html
export function HomePage() {
  const { user } = useAuth()
  const { searching } = useListSearch()
  const noLists = useLists().data?.length === 0 // the same cache as the rows: no extra request
  const subtitle = searching ? "Search results" : noLists ? "Let's make your first list" : "Newest lists"

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="min-w-0 text-[26px]/[1.2] wrap-anywhere">
          <span className="block font-semibold">Hello {user?.name}!</span>
          {/* "Pinned lists" in the design, once lists can be pinned (BACKLOG.md B19). */}
          <span className="block font-extrabold text-orange-text">{subtitle}</span>
        </h1>
        {/* With no lists, the empty state has its own New list button (design/empty-home.dc.html). */}
        {!noLists && (
          <NewListDialog>
            <Button className="h-11 bg-ink px-5 font-bold text-ink-foreground hover:bg-ink/90">
              <Plus aria-hidden="true" />
              New list
            </Button>
          </NewListDialog>
        )}
      </header>
      <ListsOverview />
    </>
  )
}
