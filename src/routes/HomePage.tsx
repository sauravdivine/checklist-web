import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { ListsOverview } from "@/features/lists/ListsOverview"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useListSearch } from "@/features/lists/useListSearch"

// "/": every list. Design: design/home-o3.dc.html
export function HomePage() {
  const { user } = useAuth()
  const { searching } = useListSearch()

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="min-w-0 text-[26px]/[1.2] wrap-anywhere">
          <span className="block font-semibold">Hello {user?.name}!</span>
          {/* "Pinned lists" in the design, once lists can be pinned (BACKLOG.md B19). */}
          <span className="block font-extrabold text-orange-text">{searching ? "Search results" : "Newest lists"}</span>
        </h1>
        <NewListDialog>
          <Button className="h-11 bg-ink px-5 font-bold text-ink-foreground hover:bg-ink/90">
            <Plus aria-hidden="true" />
            New list
          </Button>
        </NewListDialog>
      </header>
      <ListsOverview />
    </>
  )
}
