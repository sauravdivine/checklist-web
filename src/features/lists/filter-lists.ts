import type { ListSummary } from "@/features/lists/types"

// The lists whose title contains the search text.
export function filterLists(lists: ListSummary[], query: string): ListSummary[] {
  const text = query.trim().toLocaleLowerCase()
  return lists.filter((list) => list.title.toLocaleLowerCase().includes(text))
}

// The chips All · Mine · Shared above the rows on home (design: design/empty-states.dc.html).
export type ListChip = "all" | "mine" | "shared"

// "mine": the lists I own. "shared": lists with more than one person, both ways: ones I shared and ones
// shared with me (memberCount includes the owner). So a list I shared is in Mine AND in Shared.
// A pure function like filterLists: no React, so it is easy to test.
export function filterByChip(lists: ListSummary[], chip: ListChip, myId: string | undefined): ListSummary[] {
  if (chip === "mine") return lists.filter((list) => list.ownerId === myId)
  if (chip === "shared") return lists.filter((list) => list.memberCount > 1)
  return lists
}

// The "Shared with me" page: lists someone else owns, that I am a member of.
export function sharedWithMe(lists: ListSummary[], myId: string | undefined): ListSummary[] {
  return lists.filter((list) => list.ownerId !== myId)
}
