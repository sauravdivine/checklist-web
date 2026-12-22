import { useOutletContext } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { filterLists } from "@/features/lists/filter-lists"
import { ListCard } from "@/features/lists/ListCard"
import { ListFilters } from "@/features/lists/ListFilters"
import { listColour } from "@/features/lists/list-colours"
import { ListRow } from "@/features/lists/ListRow"
import { LoadError } from "@/features/lists/LoadError"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useLists } from "@/features/lists/queries"
import { useListSearch } from "@/features/lists/useListSearch"
import type { LayoutContext } from "@/features/panel/panel-tabs"

const CARDS = "grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
const CARD_COUNT = 3

// The newest lists as cards, then every list as a row. While searching: only the matching rows.
export function ListsOverview() {
  const { data: lists, isPending, refetch } = useLists()
  const { user } = useAuth()
  const { query, searching, setQuery } = useListSearch()
  const { focusSearch } = useOutletContext<LayoutContext>()
  const found = filterLists(lists ?? [], query)

  function clearSearch() {
    setQuery("")
    focusSearch() // the button disappears, so the keyboard focus needs a new place
  }

  if (isPending) {
    return (
      <div role="status" aria-label="Loading your lists" className="flex animate-pulse flex-col gap-4.5">
        <div className={CARDS}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-25 rounded-card bg-muted" />
          ))}
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-13 rounded-xl bg-muted" />
        ))}
      </div>
    )
  }
  // Data from an earlier load is still worth showing when a refetch fails.
  if (!lists) return <LoadError message="Could not load your lists." onRetry={() => void refetch()} />
  if (lists.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted-foreground">No lists yet. Create your first one.</p>
        <NewListDialog>
          <Button>Create a list</Button>
        </NewListDialog>
      </div>
    )
  }

  return (
    <>
      {!searching && (
        <ul aria-label="Newest lists" className={CARDS}>
          {lists.slice(0, CARD_COUNT).map((list) => (
            <li key={list.id} className="flex min-w-0">
              <ListCard list={list} colour={listColour(lists, list.id)} />
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="all-lists" className="flex flex-col gap-4.5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          <h2 id="all-lists" className="text-lg/normal font-extrabold">
            {searching ? "Matching lists" : "All lists"}{" "}
            <span className="font-semibold text-muted-foreground">{found.length}</span>
          </h2>
          <ListFilters />
        </div>
        {/* Read out by screen readers while typing. */}
        <p role="status" className="sr-only">
          {searching && `${found.length} ${found.length === 1 ? "list" : "lists"} found`}
        </p>
        {found.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="wrap-anywhere text-muted-foreground">No lists match “{query.trim()}”.</p>
            <Button onClick={clearSearch}>Clear search</Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {found.map((list) => (
              <li key={list.id}>
                <ListRow list={list} colour={listColour(lists, list.id)} myId={user?.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
