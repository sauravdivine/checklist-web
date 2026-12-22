import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it } from "vitest"

import type { Item, ListDetail, ListSummary } from "@/features/lists/types"
import { applyEvent } from "@/features/live/apply-event"
import type { InboxInvite, Invite } from "@/features/share/types"

// applyEvent on its own: a QueryClient with data in it, one event, then look at the cache.

const ME = "me"
const dates = { createdAt: "2026-12-22T00:00:00Z", updatedAt: "2026-12-22T00:00:00Z" }
const item = (id: string, done = false, doneById: string | null = null): Item => ({ id, title: id, done, doneById, ...dates })

let client: QueryClient
const detail = () => client.getQueryData<ListDetail>(["lists", "L"])!
const summary = () => client.getQueryData<ListSummary[]>(["lists"])!.find((list) => list.id === "L")

beforeEach(() => {
  client = new QueryClient()
  client.setQueryData<ListDetail>(["lists", "L"], {
    id: "L",
    title: "Trip",
    ownerId: ME,
    items: [item("Tent"), item("Map", true, ME)],
    members: [
      { id: ME, name: "Sam", email: "sam@example.com", role: "owner" },
      { id: "p", name: "Priya", email: "priya@example.com", role: "member" },
    ],
    ...dates,
  })
  client.setQueryData<ListSummary[]>(["lists"], [
    { id: "L", title: "Trip", ownerId: ME, itemCount: 2, doneCount: 1, memberCount: 2, ...dates },
  ])
})

describe("items", () => {
  it("replaces an item by id and counts again, so the same event twice changes nothing", () => {
    const event = { type: "item.updated", listId: "L", item: item("Tent", true, "p") } as const
    applyEvent(client, event, ME)
    applyEvent(client, event, ME)

    expect(detail().items.map((i) => [i.id, i.done])).toEqual([["Tent", true], ["Map", true]])
    expect(summary()).toMatchObject({ itemCount: 2, doneCount: 2 })
  })

  it("adds a new item once, at the end", () => {
    const event = { type: "item.created", listId: "L", item: item("Sunscreen") } as const
    applyEvent(client, event, ME)
    applyEvent(client, event, ME)

    expect(detail().items.map((i) => i.id)).toEqual(["Tent", "Map", "Sunscreen"])
    expect(summary()?.itemCount).toBe(3)
  })

  it("refetches the overview when the list itself is not in the cache", () => {
    client.removeQueries({ queryKey: ["lists", "L"], exact: true })
    applyEvent(client, { type: "item.deleted", listId: "L", itemId: "Tent" }, ME)

    expect(client.getQueryState(["lists"])?.isInvalidated).toBe(true)
  })

  it("ignores an update for an item whose tick is still on its way", () => {
    // A tick that never finishes, like one waiting for the server
    const tick = client.getMutationCache().build(client, {
      mutationKey: ["toggle-item", "L"],
      mutationFn: () => new Promise(() => {}),
    })
    void tick.execute({ itemId: "Tent", done: false })

    // My own older event: done: true. The screen already shows the newer "not done".
    applyEvent(client, { type: "item.updated", listId: "L", item: item("Tent", true, ME) }, ME)
    expect(detail().items[0].done).toBe(false)

    // Another item of the same list is not held back
    applyEvent(client, { type: "item.updated", listId: "L", item: item("Map", false) }, ME)
    expect(detail().items[1].done).toBe(false)
  })
})

describe("the 'ticked' notice", () => {
  it("names the person when someone else ticks", () => {
    const notice = applyEvent(client, { type: "item.updated", listId: "L", item: item("Tent", true, "p") }, ME)
    expect(notice).toEqual({ kind: "ticked", by: "Priya", item: "Tent", list: "Trip" })
  })

  it("stays quiet for my own tick, a rename of a done item, and an untick", () => {
    expect(applyEvent(client, { type: "item.updated", listId: "L", item: item("Tent", true, ME) }, ME)).toBeNull()
    const renamed = { ...item("Map", true, "p"), title: "Big map" }
    expect(applyEvent(client, { type: "item.updated", listId: "L", item: renamed }, ME)).toBeNull()
    expect(applyEvent(client, { type: "item.updated", listId: "L", item: item("Map", false) }, ME)).toBeNull()
  })
})

describe("lists and members", () => {
  it("renames the list on home and on its page", () => {
    applyEvent(client, { type: "list.renamed", listId: "L", list: { id: "L", title: "Goa", ownerId: ME, ...dates } }, ME)
    expect(detail().title).toBe("Goa")
    expect(summary()?.title).toBe("Goa")
  })

  it("adds my new list from another tab once, first", () => {
    const event = { type: "list.created", listId: "N", list: { id: "N", title: "New", ownerId: ME, ...dates } } as const
    applyEvent(client, event, ME)
    applyEvent(client, event, ME)
    expect(client.getQueryData<ListSummary[]>(["lists"])!.map((list) => list.id)).toEqual(["N", "L"])
  })

  it("takes a deleted list off home and says it is gone", () => {
    expect(applyEvent(client, { type: "list.deleted", listId: "L" }, ME)).toEqual({ kind: "list-gone", listId: "L", reason: "deleted" })
    expect(summary()).toBeUndefined()
  })

  it("updates the people and the count when someone joins or is removed", () => {
    applyEvent(client, { type: "member.joined", listId: "L", member: { id: "r", name: "Rahul", email: "r@example.com", role: "member" } }, ME)
    expect(summary()?.memberCount).toBe(3)

    expect(applyEvent(client, { type: "member.removed", listId: "L", userId: "p" }, ME)).toBeNull()
    expect(detail().members.map((m) => m.name)).toEqual(["Sam", "Rahul"])
    expect(summary()?.memberCount).toBe(2)
  })

  it("says the list is gone when I am the one removed", () => {
    expect(applyEvent(client, { type: "member.removed", listId: "L", userId: ME }, ME)).toEqual({ kind: "list-gone", listId: "L", reason: "removed" })
    expect(summary()).toBeUndefined()
  })
})

describe("invites", () => {
  const invite: InboxInvite = { id: "i1", createdAt: dates.createdAt, list: { id: "X", title: "Party" }, invitedBy: { id: "p", name: "Priya" } }

  it("adds a new invite to the inbox once, and removes it from the inbox and the owner's pending list", () => {
    client.setQueryData<InboxInvite[]>(["invites"], [])
    client.setQueryData<Invite[]>(["lists", "X", "invites"], [{ id: "i1", email: "me@example.com", kind: "account", expiresAt: "", createdAt: "" }])

    applyEvent(client, { type: "invite.received", invite }, ME)
    applyEvent(client, { type: "invite.received", invite }, ME)
    expect(client.getQueryData<InboxInvite[]>(["invites"])).toHaveLength(1)

    applyEvent(client, { type: "invite.removed", listId: "X", inviteId: "i1" }, ME)
    expect(client.getQueryData<InboxInvite[]>(["invites"])).toEqual([])
    expect(client.getQueryData<Invite[]>(["lists", "X", "invites"])).toEqual([])
  })
})
