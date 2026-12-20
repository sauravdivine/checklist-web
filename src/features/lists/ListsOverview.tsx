import { Button } from "@/components/ui/button"
import { ListCard } from "@/features/lists/ListCard"
import { ListFilters } from "@/features/lists/ListFilters"
import { listColour } from "@/features/lists/list-colours"
import { ListRow } from "@/features/lists/ListRow"
import { LoadError } from "@/features/lists/LoadError"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useLists } from "@/features/lists/queries"

const CARDS = "grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
const CARD_COUNT = 3

// The newest lists as cards, then every list as a row.
export function ListsOverview() {
  const { data: lists, isPending, refetch } = useLists()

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
      <ul aria-label="Newest lists" className={CARDS}>
        {lists.slice(0, CARD_COUNT).map((list) => (
          <li key={list.id} className="flex min-w-0">
            <ListCard list={list} colour={listColour(lists, list.id)} />
          </li>
        ))}
      </ul>
      <section aria-labelledby="all-lists" className="flex flex-col gap-4.5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          <h2 id="all-lists" className="text-lg/normal font-extrabold">
            All lists <span className="font-semibold text-muted-foreground">{lists.length}</span>
          </h2>
          <ListFilters />
        </div>
        <ul className="flex flex-col gap-1.5">
          {lists.map((list) => (
            <li key={list.id}>
              <ListRow list={list} colour={listColour(lists, list.id)} />
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
