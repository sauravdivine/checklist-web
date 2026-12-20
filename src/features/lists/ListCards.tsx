import { ListCard } from "@/features/lists/ListCard"
import { LoadError } from "@/features/lists/LoadError"
import { useLists } from "@/features/lists/queries"

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4"

export function ListCards() {
  const { data: lists, isPending, isError, refetch } = useLists()

  if (isPending) {
    return (
      <div role="status" aria-label="Loading your lists" className={GRID}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-card bg-muted" />
        ))}
      </div>
    )
  }
  // Data from an earlier load is still worth showing when a refetch fails.
  if (isError && !lists) return <LoadError message="Could not load your lists." onRetry={() => void refetch()} />
  if (!lists?.length) return null

  return (
    <nav aria-label="Your lists" className={GRID}>
      {lists.map((list, i) => (
        // Counted from the oldest, so a new list does not change the colour of the others.
        <ListCard key={list.id} list={list} colourIndex={lists.length - 1 - i} />
      ))}
    </nav>
  )
}
