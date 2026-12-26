import { StrictMode } from "react"
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { Item, ListDetail } from "@/features/lists/types"
import { setAccessToken } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// The list features through the real App, signed in. Only fetch is fake.

const user = { id: "1", email: "sam@example.com", name: "Sam" }
const dates = { createdAt: "2026-12-19T00:00:00Z", updatedAt: "2026-12-19T00:00:00Z" }

const makeItem = (title: string): Item => ({ id: title, title, done: false, doneById: null, ...dates })
const makeList = (title: string, items: string[] = []): ListDetail => ({
  id: title,
  title,
  ownerId: user.id,
  items: items.map(makeItem),
  members: [{ ...user, role: "owner" }],
  ...dates,
})

// A small backend that remembers its lists, newest first.
function backend(lists: ListDetail[]) {
  // `failing`: every change answers 500. `ticks`: each PATCH waits here until the test answers it.
  const server = { lists, failing: false, ticks: new Map<string, (ok: boolean) => void>() }

  const requests = mockFetch(async ({ route, body }) => {
    const [method, path] = route.split(" ")
    if (path === "/auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (path === "/auth/me") return { status: 200, body: user }
    // A list opens on the People tab, which asks for the list's invites
    if (method === "GET" && path.endsWith("/invites")) return { status: 200, body: [] }
    if (method !== "GET" && server.failing) return errorReply(500, "Internal server error")

    const [, , listId, , itemId] = path.split("/")
    const { title, done } = (body ?? {}) as { title: string; done: boolean }

    if (!listId) {
      if (method === "POST") {
        const list = makeList(title)
        server.lists = [list, ...server.lists]
        return { status: 201, body: list }
      }
      const summaries = server.lists.map(({ items, ...list }) => ({
        ...list,
        itemCount: items.length,
        doneCount: items.filter((item) => item.done).length,
        memberCount: list.members.length,
      }))
      return { status: 200, body: summaries }
    }

    const list = server.lists.find((list) => list.id === listId)
    if (!list) return errorReply(404, "List not found")
    if (method === "POST") {
      const item = makeItem(title)
      list.items = [...list.items, item]
      return { status: 201, body: item }
    }
    if (method === "DELETE") {
      if (itemId) list.items = list.items.filter((item) => item.id !== itemId)
      else server.lists = server.lists.filter((other) => other !== list)
      return { status: 204 }
    }
    if (method === "PATCH" && title) {
      if (!itemId) list.title = title
      else list.items = list.items.map((item) => (item.id === itemId ? { ...item, title } : item))
      return { status: 200, body: list }
    }
    if (method === "PATCH") {
      const ok = await new Promise<boolean>((resolve) => server.ticks.set(itemId, resolve))
      if (!ok) return errorReply(500, "Internal server error")
      list.items = list.items.map((item) =>
        item.id === itemId ? { ...item, done, doneById: done ? user.id : null } : item,
      )
      return { status: 200, body: list.items.find((item) => item.id === itemId) }
    }
    return { status: 200, body: list }
  })

  // Answers the waiting PATCH of one item.
  async function answer(itemId: string, ok: boolean) {
    await waitFor(() => expect(server.ticks.has(itemId)).toBe(true))
    await act(async () => server.ticks.get(itemId)!(ok))
  }

  return { server, requests, answer }
}

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

const tick = async (title: string) =>
  userEvent.click(await screen.findByRole("button", { name: `Mark as done: ${title}` }))
// Back to home, where the cards and rows show the counts.
const goHome = () => userEvent.click(screen.getAllByRole("link", { name: "All lists" })[0])
const card = (name: RegExp) => screen.findByRole("link", { name })
const isDone = (title: string) => screen.queryByRole("button", { name: `Mark as not done: ${title}` }) !== null
// The lists and the open list. Not the open People tab's invites, which refresh with the list (same key prefix).
const gets = (requests: { route: string }[]) =>
  requests.filter((request) => request.route.startsWith("GET /lists") && !request.route.endsWith("/invites"))

beforeEach(() => setAccessToken(null))

describe("opening lists", () => {
  it("shows the three newest lists as cards and every list as a row", async () => {
    backend(["Five", "Four", "Three", "Two", "One"].map((title) => makeList(title, ["Milk"])))
    openApp("/")

    const cards = await screen.findByRole("list", { name: "Newest lists" })
    expect(within(cards).getAllByRole("link").map((link) => link.textContent)).toEqual([
      expect.stringContaining("Five"),
      expect.stringContaining("Four"),
      expect.stringContaining("Three"),
    ])
    const all = screen.getByRole("region", { name: "All lists 5" })
    expect(within(all).getAllByRole("link")).toHaveLength(5)
  })

  it("goes from home to a list, back, and to another list", async () => {
    backend([makeList("Trip", ["Tent"]), makeList("Groceries", ["Milk"])])
    openApp("/")
    await userEvent.click((await screen.findAllByRole("link", { name: /Trip/ }))[0])
    expect(await screen.findByRole("heading", { name: "Trip" })).toBeTruthy()
    expect(await screen.findByText("Tent")).toBeTruthy()

    await goHome()
    await userEvent.click((await screen.findAllByRole("link", { name: /Groceries/ }))[0])
    expect(await screen.findByText("Milk")).toBeTruthy()
    expect(screen.queryByText("Tent")).toBeNull()
  })

  it("says so when the list does not exist, and does not retry", async () => {
    const { requests } = backend([])
    openApp("/lists/gone")

    expect(await screen.findByText("This list isn't here")).toBeTruthy()
    // At most two: StrictMode mounts twice. Retries would add more.
    expect(requests.filter((request) => request.route === "GET /lists/gone").length).toBeLessThanOrEqual(2)
  })
})

describe("creating", () => {
  it("creates the first list and opens it", async () => {
    const { requests } = backend([])
    openApp("/")
    await screen.findByText("You have no lists yet")
    await userEvent.click(screen.getByRole("button", { name: "New list" }))
    await userEvent.type(await screen.findByLabelText("Name"), "  Groceries ")
    await userEvent.click(screen.getByRole("button", { name: "Create list" }))

    expect(await screen.findByRole("heading", { name: "Groceries" })).toBeTruthy()
    expect(window.location.pathname).toBe("/lists/Groceries")
    expect(requests.find((request) => request.route === "POST /lists")?.body).toEqual({ title: "Groceries" })
  })

  it("keeps the dialog and the name when creating fails", async () => {
    const { server } = backend([])
    openApp("/")
    await screen.findByText("You have no lists yet")
    await userEvent.click(screen.getByRole("button", { name: "New list" }))
    server.failing = true
    await userEvent.type(await screen.findByLabelText("Name"), "Groceries")
    await userEvent.click(screen.getByRole("button", { name: "Create list" }))

    expect(await screen.findByText("Could not create the list. Please try again.")).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Groceries")
  })

  it("adds an item, scrolls to it, empties the field and updates the card", async () => {
    const scrolled: { row: Element; block?: ScrollLogicalPosition }[] = []
    Element.prototype.scrollIntoView = vi.fn(function (this: Element, options?: boolean | ScrollIntoViewOptions) {
      scrolled.push({ row: this, block: typeof options === "object" ? options.block : undefined })
    })
    backend([makeList("Groceries")])
    openApp("/lists/Groceries")
    const field = await screen.findByLabelText<HTMLInputElement>("Add an item")
    await userEvent.type(field, "Milk{Enter}")

    const tick = await screen.findByRole("button", { name: "Mark as done: Milk" })
    await waitFor(() => expect(field.value).toBe(""))
    // The add box sticks to the bottom, so the new row is scrolled into view (jsdom draws nothing: a fake).
    // React in development may run a new effect twice; both go to the same row, which changes nothing on screen.
    await waitFor(() => expect(scrolled.length).toBeGreaterThan(0))
    expect(scrolled.every(({ row, block }) => row === tick.closest("li") && block === "nearest")).toBe(true)
    const count = scrolled.length
    await userEvent.type(field, "Eggs") // the page draws again: no new scroll
    expect(scrolled).toHaveLength(count)
    await goHome()
    expect(await card(/Groceries0 of 1 done/)).toBeTruthy()
  })

  it("keeps the text when adding fails", async () => {
    const { server } = backend([makeList("Groceries")])
    openApp("/lists/Groceries")
    const field = await screen.findByLabelText<HTMLInputElement>("Add an item")
    server.failing = true
    await userEvent.type(field, "Milk{Enter}")

    expect(await screen.findByText("Could not add the item. Please try again.")).toBeTruthy()
    expect(field.value).toBe("Milk")
  })
})

describe("ticking", () => {
  it("shows the tick before the server answers, then updates the card", async () => {
    const { answer } = backend([makeList("Groceries", ["Milk", "Eggs"])])
    openApp("/lists/Groceries")
    await tick("Milk")

    await waitFor(() => expect(isDone("Milk")).toBe(true)) // the PATCH is still waiting
    expect(screen.getByText(/^1 of 2 done/)).toBeTruthy()

    await answer("Milk", true)
    expect(isDone("Milk")).toBe(true)
    await goHome()
    expect(await card(/Groceries1 of 2 done/)).toBeTruthy()
  })

  it("takes back only the tick that failed", async () => {
    const { answer } = backend([makeList("Groceries", ["Milk", "Eggs"])])
    openApp("/lists/Groceries")
    await tick("Milk")
    await tick("Eggs")
    await answer("Milk", false)

    expect(await screen.findByText("Could not save the change. Please try again.")).toBeTruthy()
    await waitFor(() => expect(isDone("Milk")).toBe(false))
    expect(isDone("Eggs")).toBe(true) // still waiting for its answer

    await answer("Eggs", true)
    expect(await screen.findByText(/^1 of 2 done/)).toBeTruthy()
    expect([isDone("Milk"), isDone("Eggs")]).toEqual([false, true])
  })

  it("refreshes only after the last of several quick ticks", async () => {
    const { requests, answer } = backend([makeList("Groceries", ["Milk", "Eggs"])])
    openApp("/lists/Groceries")
    await tick("Milk")
    await tick("Eggs")
    const before = gets(requests).length

    await answer("Milk", true)
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(gets(requests)).toHaveLength(before)
    expect([isDone("Milk"), isDone("Eggs")]).toEqual([true, true])

    await answer("Eggs", true)
    await waitFor(() => expect(gets(requests)).toHaveLength(before + 2)) // the cards and the open list
  })
})

describe("renaming and deleting", () => {
  const button = (name: string) => screen.findByRole("button", { name })
  const rename = async (opener: string, title: string) => {
    await userEvent.click(await button(opener))
    const field = await screen.findByLabelText("Name")
    await userEvent.clear(field)
    await userEvent.type(field, title)
    await userEvent.click(await button("Save"))
  }

  it("renames a list, also on home", async () => {
    const { requests } = backend([makeList("Trip", ["Tent"])])
    openApp("/lists/Trip")
    await rename("Rename list", " Goa trip ")

    expect(await screen.findByRole("heading", { name: "Goa trip" })).toBeTruthy()
    expect(requests.find((request) => request.route === "PATCH /lists/Trip")?.body).toEqual({ title: "Goa trip" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await goHome()
    expect(await card(/Goa trip0 of 1 done/)).toBeTruthy()
  })

  it("renames an item", async () => {
    backend([makeList("Trip", ["Tent", "Rope"])])
    openApp("/lists/Trip")
    await rename("Rename: Tent", "Big tent")

    expect(await button("Mark as done: Big tent")).toBeTruthy()
    expect(await button("Mark as done: Rope")).toBeTruthy()
    expect(screen.queryByText("Tent")).toBeNull()
  })

  it("sends nothing when the name did not change", async () => {
    const { requests } = backend([makeList("Trip")])
    openApp("/lists/Trip")
    await rename("Rename list", "Trip")

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(requests.some((request) => request.route.startsWith("PATCH"))).toBe(false)
  })

  it("deletes an item after asking, and moves the focus to the title", async () => {
    const { requests } = backend([makeList("Trip", ["Tent", "Rope"])])
    openApp("/lists/Trip")
    await userEvent.click(await button("Delete: Tent"))
    expect(requests.some((request) => request.route.startsWith("DELETE"))).toBe(false)
    await userEvent.click(await button("Delete item"))

    await waitFor(() => expect(screen.queryByText("Tent")).toBeNull())
    expect(await screen.findByText(/^0 of 1 done/)).toBeTruthy()
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Trip"))
  })

  it("deletes a list, goes home and does not ask the server for it again", async () => {
    const { requests } = backend([makeList("Trip", ["Tent", "Rope"]), makeList("Books")])
    openApp("/lists/Trip")
    await userEvent.click(await button("Delete list"))
    expect(await screen.findByText("This list and its 2 items will be deleted. This cannot be undone.")).toBeTruthy()
    const before = requests.length
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete list" }))

    expect(await screen.findByRole("region", { name: "All lists 1" })).toBeTruthy()
    expect(window.location.pathname).toBe("/")
    expect(screen.queryByText("Trip")).toBeNull()
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    const after = requests.slice(before).map((request) => request.route)
    expect(after).toContain("DELETE /lists/Trip")
    expect(after).not.toContain("GET /lists/Trip")
  })

  it("keeps the dialog open with a message when it fails", async () => {
    const { server } = backend([makeList("Trip", ["Tent"])])
    openApp("/lists/Trip")
    await button("Delete: Tent")
    server.failing = true
    await rename("Rename list", "Goa")
    expect(await screen.findByText("Could not save the name. Please try again.")).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Goa")
    await userEvent.click(await button("Cancel"))

    await userEvent.click(await button("Delete: Tent"))
    await userEvent.click(await button("Delete item"))
    expect(await screen.findByText("Could not delete it. Please try again.")).toBeTruthy()
    await userEvent.click(await button("Cancel"))
    expect(await button("Mark as done: Tent")).toBeTruthy()
  })

  it("only the owner can rename or delete a list", async () => {
    backend([{ ...makeList("Trip", ["Tent"]), ownerId: "someone else" }])
    openApp("/lists/Trip")
    expect(await button("Rename: Tent")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Rename list" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Delete list" })).toBeNull()
  })
})
