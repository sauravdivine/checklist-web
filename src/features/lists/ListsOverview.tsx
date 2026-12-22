import { ListChecks, Plus, Search, Users } from "lucide-react"

import { EmptyState } from "@/components/EmptyState"
import { useAuth } from "@/features/auth/auth-context"
import { EmptyHome } from "@/features/lists/EmptyHome"
import { filterByChip, filterLists } from "@/features/lists/filter-lists"
import { ListCard } from "@/features/lists/ListCard"
import { ListFilters } from "@/features/lists/ListFilters"
import { listColour } from "@/features/lists/list-colours"
import { ListRow } from "@/features/lists/ListRow"
import { LoadError } from "@/features/lists/LoadError"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useLists } from "@/features/lists/queries"
import { useListFilter } from "@/features/lists/useListFilter"
import { useListSearch } from "@/features/lists/useListSearch"

const CARDS = "grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
const CARD_COUNT = 3

// A chip with no lists in it. "shared" is in the design; "mine" follows it (DECISIONS.md D64).
const EMPTY_CHIP = {
  mine: { icon: ListChecks, tile: "bg-tile-blue", title: "No lists of your own", text: "Lists you make show up under Mine." },
  shared: {
    icon: Users,
    tile: "bg-tile-mint",
    title: "No shared lists",
    text: "Lists you share, or that others share with you, show up under Shared.",
  },
}

const LINK_BUTTON =
  "cursor-pointer rounded-sm font-bold text-orange-text outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"

// The newest lists as cards, then every list as a row. The chips and the search only change the rows.
// While searching the cards are hidden.
export function ListsOverview() {
  const { data: lists, isPending, refetch } = useLists()
  const { user } = useAuth()
  const { query, searching } = useListSearch()
  const { chip, setChip } = useListFilter()
  // Calculated, not stored: the lists, the chip and the text decide what shows (like the search, D53).
  const found = filterLists(filterByChip(lists ?? [], chip, user?.id), query)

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
  if (lists.length === 0) return <EmptyHome />

  return (
    <>
      {!searching && (
        <ul aria-label="Newest lists" className={CARDS}>
          {lists.slice(0, CARD_COUNT).map((list) => (
            <li key={list.id} className="flex min-w-0">
              <ListCard list={list} colour={listColour(lists, list.id)} />
            </li>
          ))}
          {/* With one or two lists, the empty spots become a New list button (design/empty-states.dc.html). */}
          {lists.length < CARD_COUNT && (
            <li className="flex min-w-0">
              <NewListDialog>
                <button
                  type="button"
                  className="flex min-h-25 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border-2 border-dashed font-bold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span aria-hidden="true" className="inline-flex size-8.5 items-center justify-center rounded-full bg-muted">
                    <Plus className="size-4" />
                  </span>
                  New list
                </button>
              </NewListDialog>
            </li>
          )}
        </ul>
      )}
      <section aria-labelledby="all-lists" className="flex flex-col gap-4.5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          <h2 id="all-lists" className="text-lg/normal font-extrabold">
            {searching ? "Matching lists" : "All lists"}{" "}
            <span className="font-semibold text-muted-foreground">{found.length}</span>
          </h2>
          <ListFilters chip={chip} onChipChange={setChip} />
        </div>
        {/* Read out by screen readers while typing. */}
        <p role="status" className="sr-only">
          {searching && `${found.length} ${found.length === 1 ? "list" : "lists"} found`}
        </p>
        {found.length === 0 && searching ? (
          // Design: "No lists or items match". Only titles are searched today (BACKLOG.md B18), so "lists".
          // No button: the search box has its own clear button.
          <EmptyState icon={Search} tile="bg-tile-blue" title={`No lists match “${query.trim()}”`} frame="line">
            Try another word, or check the spelling.
          </EmptyState>
        ) : found.length === 0 && chip !== "all" ? (
          <EmptyState
            icon={EMPTY_CHIP[chip].icon}
            tile={EMPTY_CHIP[chip].tile}
            title={EMPTY_CHIP[chip].title}
            frame="fill"
            action={
              <button type="button" onClick={() => setChip("all")} className={LINK_BUTTON}>
                Show all lists
              </button>
            }
          >
            {EMPTY_CHIP[chip].text}
          </EmptyState>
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
