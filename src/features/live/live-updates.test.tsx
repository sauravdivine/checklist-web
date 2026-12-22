import { StrictMode } from "react"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { Item, ListDetail } from "@/features/lists/types"
import { setAccessToken } from "@/lib/api"
import { liveStream, mockFetch } from "@/test/mock-fetch"

// The stream through the real App: a fake server pushes events, the page must follow.

const me = { id: "1", email: "sam@example.com", name: "Sam" }
const priya = { id: "2", email: "priya@example.com", name: "Priya" }
const dates = { createdAt: "2026-12-22T00:00:00Z", updatedAt: "2026-12-22T00:00:00Z" }
const tent: Item = { id: "tent", title: "Tent", done: false, doneById: null, ...dates }

function backend() {
  let token = 0 // every refresh gives a new access token: "t1", "t2"...
  const list: ListDetail = {
    id: "trip",
    title: "Trip",
    ownerId: me.id,
    items: [tent],
    members: [
      { ...me, role: "owner" },
      { ...priya, role: "member" },
    ],
    ...dates,
  }
  const requests = mockFetch(({ route }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: `t${++token}` } }
    if (route === "GET /auth/me") return { status: 200, body: me }
    if (route === "GET /invites") return { status: 200, body: [] }
    if (route === "GET /lists") {
      const { items, members, ...rest } = list
      return { status: 200, body: [{ ...rest, itemCount: items.length, doneCount: 0, memberCount: members.length }] }
    }
    if (route === "GET /lists/trip") return { status: 200, body: list }
    if (route === "GET /lists/trip/invites") return { status: 200, body: [] }
    if (route === "DELETE /lists/trip") {
      // The real server sends the event to every member, me included, around the time it answers.
      // "before": the event comes while my delete is still waiting for its answer.
      if (deleteEvent === "before") {
        stream.send({ type: "list.deleted", listId: "trip" })
        return new Promise((resolve) => setTimeout(() => resolve({ status: 204 }), 50))
      }
      setTimeout(() => stream.send({ type: "list.deleted", listId: "trip" }), 20)
      return { status: 204 }
    }
    return { status: 404, body: { statusCode: 404, message: "Not found", error: "Not Found" } }
  })
  const stream = liveStream()
  return { requests, live: stream }
}

let deleteEvent: "before" | "after" = "after"

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// Waits until the stream has opened more than `after` times and is open now (only an open stream can carry events).
// StrictMode mounts twice in dev, so the first open may already be the second.
async function opened(live: ReturnType<typeof liveStream>, after = 0) {
  await waitFor(() => expect(live.opens.length).toBeGreaterThan(after), { timeout: 3000 }) // a reopen waits 1 to 3 s
  await waitFor(() => expect(() => live.send({ type: "noop" })).not.toThrow())
}

beforeEach(() => setAccessToken(null))
afterEach(() => vi.restoreAllMocks())

describe("live updates", () => {
  it("shows a tick by someone else at once, with a toast", async () => {
    const { live } = backend()
    openApp("/lists/trip")
    await screen.findByRole("button", { name: "Mark as done: Tent" })
    await opened(live)

    live.send({ type: "item.updated", listId: "trip", item: { ...tent, done: true, doneById: priya.id } })

    expect(await screen.findByRole("button", { name: "Mark as not done: Tent" })).toBeTruthy()
    expect(screen.getByText("Done by Priya")).toBeTruthy()
    expect(await screen.findByText("Priya ticked “Tent”")).toBeTruthy()
  })

  it("sends the access token, and refetches what is on screen each time the stream opens again", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0) // the shortest wait before opening again, 1 s
    const { live, requests } = backend()
    openApp("/lists/trip")
    await screen.findByText("Tent")
    await opened(live)
    expect(live.opens[0]).toBe("Bearer t1")
    const fetches = () => requests.filter((r) => r.route === "GET /lists/trip").length
    const before = fetches()
    const opens = live.opens.length

    live.end() // e.g. the Wi-Fi dropped: events sent until it is back are lost
    await opened(live, opens)

    // The resync: the open list is fetched again, so a change made while the stream was closed shows up
    await waitFor(() => expect(fetches()).toBe(before + 1), { timeout: 3000 })
  })

  it("leaves the open list when it is deleted by the owner", async () => {
    const { live } = backend()
    openApp("/lists/trip")
    await screen.findByText("Tent")
    await opened(live)

    live.send({ type: "list.deleted", listId: "trip" })

    expect(await screen.findByText("This list was deleted.")).toBeTruthy()
    await waitFor(() => expect(window.location.pathname).toBe("/"))
  })

  it.each(["before", "after"] as const)("does not say 'was deleted' to the person who deleted it (event %s the answer)", async (when) => {
    deleteEvent = when
    // A spy, not the screen: Sonner keeps its toasts between tests, so an earlier test's toast may still be there
    const info = vi.spyOn(toast, "info")
    const { live } = backend()
    openApp("/lists/trip")
    await screen.findByText("Tent")
    await opened(live)

    await userEvent.click(screen.getByRole("button", { name: "Delete list" }))
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete list" }))

    await waitFor(() => expect(window.location.pathname).toBe("/"))
    await new Promise((resolve) => setTimeout(resolve, 100)) // the event has arrived
    expect(info).not.toHaveBeenCalled()
  })

  it("puts a new invite in the inbox", async () => {
    const { live } = backend()
    openApp("/")
    const bell = await screen.findByRole("button", { name: "Invites" })
    await opened(live)

    live.send({
      type: "invite.received",
      invite: { id: "i1", createdAt: dates.createdAt, list: { id: "party", title: "Party" }, invitedBy: { id: priya.id, name: "Priya" } },
    })

    await waitFor(() => expect(bell.getAttribute("aria-label")).toBe("Invites, 1 new"))
  })

  it("opens again with a new token when the stream ends and the old token is refused", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0) // the shortest wait, 1 s
    const { live } = backend()
    openApp("/")
    await within(document.body).findByRole("button", { name: "Invites" })
    await opened(live)

    live.status = 401 // the token expired: the next open is refused
    live.end()

    // 1 s, open → 401 → refresh → 1 s, open with the new token
    await waitFor(() => expect(live.opens.at(-1)).toBe("Bearer t2"), { timeout: 4000 })
    expect(live.opens.at(-2)).toBe("Bearer t1")
  })
})
