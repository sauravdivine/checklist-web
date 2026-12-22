import type { QueryClient } from "@tanstack/react-query"

import type { InboxInvite, Invite } from "@/features/share/types"
import type { Item, ListDetail, ListSummary, Member } from "@/features/lists/types"
import type { LiveEvent } from "@/features/live/types"

// What the page should do after an event, besides the cache. The hook turns it into a toast or a redirect.
export type Notice =
  | { kind: "ticked"; by: string; item: string; list: string } // someone else ticked an item
  | { kind: "list-gone"; listId: string; reason: "deleted" | "removed" } // a list I can no longer open

// Applies one live event to the TanStack Query cache. No React, so it is easy to test.
// Every change replaces by id, so the same event twice (my own change, or a resync) changes nothing.
// Keys: ["lists"] overview, ["lists", id] one list, ["lists", id, "invites"] its pending invites, ["invites"] my inbox.
export function applyEvent(queryClient: QueryClient, event: LiveEvent, myId: string | undefined): Notice | null {
  const detailKey = (listId: string) => ["lists", listId]
  const getDetail = (listId: string) => queryClient.getQueryData<ListDetail>(detailKey(listId))
  const setDetail = (listId: string, change: (list: ListDetail) => ListDetail) =>
    queryClient.setQueryData<ListDetail>(detailKey(listId), (old) => old && change(old))
  const setSummaries = (change: (lists: ListSummary[]) => ListSummary[]) =>
    queryClient.setQueryData<ListSummary[]>(["lists"], (old) => old && change(old))

  // The overview's counts. With the list in the cache they are counted from it, so they stay right however
  // often an event comes. Without it we cannot know if the item was new, so the overview is refetched (if shown).
  function syncCounts(listId: string) {
    const list = getDetail(listId)
    if (!list) {
      void queryClient.invalidateQueries({ queryKey: ["lists"], exact: true })
      return
    }
    setSummaries((lists) =>
      lists.map((summary) =>
        summary.id === listId
          ? {
              ...summary,
              itemCount: list.items.length,
              doneCount: list.items.filter((item) => item.done).length,
              memberCount: list.members.length,
            }
          : summary,
      ),
    )
  }

  // A list I can no longer open: out of the overview. Its own entry ["lists", id] stays: removing it while the
  // list page is still on screen would make that page fetch it again and flash "This list isn't here".
  // Once the page is gone the entry is inactive, so no resync refetches it, and TanStack drops it after 5 minutes.
  function forgetList(listId: string) {
    setSummaries((lists) => lists.filter((list) => list.id !== listId))
  }

  switch (event.type) {
    case "item.created": {
      setDetail(event.listId, (list) => ({ ...list, items: upsert(list.items, event.item) }))
      syncCounts(event.listId)
      return null
    }

    case "item.updated": {
      // My tick on this item is still on its way: the screen is ahead of this event, and showing it would flip
      // the box back for a moment. The tick refetches after the last one settles, so nothing is lost (D66).
      const ticking = queryClient.isMutating({
        mutationKey: ["toggle-item", event.listId],
        predicate: (mutation) => (mutation.state.variables as { itemId?: string } | undefined)?.itemId === event.item.id,
      })
      if (ticking > 0) return null

      const before = getDetail(event.listId)
      const old = before?.items.find((item) => item.id === event.item.id)
      setDetail(event.listId, (list) => ({ ...list, items: upsert(list.items, event.item) }))
      syncCounts(event.listId)

      // A toast only for a real change from not done to done, by someone else. A rename of a done item, or the
      // same event twice, must not say "ticked" again. Only for lists in the cache: the name comes from `members`.
      const tickedBy = event.item.doneById
      if (before && old && !old.done && event.item.done && tickedBy && tickedBy !== myId) {
        const by = before.members.find((member) => member.id === tickedBy)?.name ?? "Someone"
        return { kind: "ticked", by, item: event.item.title, list: before.title }
      }
      return null
    }

    case "item.deleted": {
      setDetail(event.listId, (list) => ({ ...list, items: list.items.filter((item) => item.id !== event.itemId) }))
      syncCounts(event.listId)
      return null
    }

    case "list.created": {
      // Only my own lists are created for me (in another tab), so it is new: no items, only me.
      setSummaries((lists) =>
        lists.some((list) => list.id === event.listId)
          ? lists
          : [{ ...event.list, itemCount: 0, doneCount: 0, memberCount: 1 }, ...lists],
      )
      return null
    }

    case "list.renamed": {
      const { title, updatedAt } = event.list
      setSummaries((lists) => lists.map((list) => (list.id === event.listId ? { ...list, title, updatedAt } : list)))
      setDetail(event.listId, (list) => ({ ...list, title, updatedAt }))
      return null
    }

    case "list.deleted": {
      forgetList(event.listId)
      return { kind: "list-gone", listId: event.listId, reason: "deleted" }
    }

    case "member.joined": {
      setDetail(event.listId, (list) => ({ ...list, members: upsert(list.members, event.member) }))
      // I joined (maybe in another tab): the list is new to me and its counts are unknown here.
      if (event.member.id === myId) void queryClient.invalidateQueries({ queryKey: ["lists"], exact: true })
      else syncCounts(event.listId)
      return null
    }

    case "member.removed": {
      if (event.userId === myId) {
        forgetList(event.listId)
        return { kind: "list-gone", listId: event.listId, reason: "removed" }
      }
      setDetail(event.listId, (list) => ({ ...list, members: list.members.filter((m) => m.id !== event.userId) }))
      syncCounts(event.listId)
      return null
    }

    case "invite.received": {
      // Newest first, like GET /invites
      queryClient.setQueryData<InboxInvite[]>(["invites"], (old) =>
        old && (old.some((invite) => invite.id === event.invite.id) ? old : [event.invite, ...old]),
      )
      return null
    }

    case "invite.removed": {
      // Accepted, declined or cancelled: gone from my inbox, and from the owner's pending list.
      const notThisOne = (invite: { id: string }) => invite.id !== event.inviteId
      queryClient.setQueryData<InboxInvite[]>(["invites"], (old) => old?.filter(notThisOne))
      queryClient.setQueryData<Invite[]>(["lists", event.listId, "invites"], (old) => old?.filter(notThisOne))
      return null
    }

    default:
      return null // a type this version does not know yet: ignore it, the next resync brings the data
  }
}

// Replace by id, or add at the end (items are oldest first, members owner first).
function upsert<T extends Item | Member>(rows: T[], row: T): T[] {
  return rows.some((old) => old.id === row.id) ? rows.map((old) => (old.id === row.id ? row : old)) : [...rows, row]
}
