import type { ListSummary } from "@/features/lists/types"

// The lists whose title contains the search text.
export function filterLists(lists: ListSummary[], query: string): ListSummary[] {
  const text = query.trim().toLocaleLowerCase()
  return lists.filter((list) => list.title.toLocaleLowerCase().includes(text))
}
