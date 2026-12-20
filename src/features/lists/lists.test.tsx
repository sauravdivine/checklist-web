import { StrictMode } from "react"
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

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
  ...dates,
})

// A small backend that remembers its lists, newest first.
function backend(lists: ListDetail[]) {
  // `failing`: POST requests answer 500. `ticks`: each PATCH waits here until the test answers it.
  const server = { lists, failing: false, ticks: new Map<string, (ok: boolean) => void>() }

  const requests = mockFetch(async ({ route, body }) => {
    const [method, path] = route.split(" ")
    if (path === "/auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (path === "/auth/me") return { status: 200, body: user }
    if (method === "POST" && server.failing) return errorReply(500, "Internal server error")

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
const isDone = (title: string) => screen.queryByRole("button", { name: `Mark as not done: ${title}` }) !== null
const gets = (requests: { route: string }[]) => requests.filter((request) => request.route.startsWith("GET /lists"))

beforeEach(() => setAccessToken(null))

describe("opening lists", () => {
  it("opens the newest list from home", async () => {
    backend([makeList("Trip", ["Tent"]), makeList("Groceries", ["Milk"])])
    openApp("/")

    expect(await screen.findByText("Tent")).toBeTruthy()
    expect(window.location.pathname).toBe("/lists/Trip")
  })

  it("switches to another list", async () => {
    backend([makeList("Trip", ["Tent"]), makeList("Groceries", ["Milk"])])
    openApp("/lists/Trip")
    await userEvent.click(await screen.findByRole("link", { name: /Groceries/ }))

    expect(await screen.findByText("Milk")).toBeTruthy()
    expect(screen.queryByText("Tent")).toBeNull()
  })

  it("says so when the list does not exist, and does not retry", async () => {
    const { requests } = backend([])
    openApp("/lists/gone")

    expect(await screen.findByText(/This list does not exist/)).toBeTruthy()
    // At most two: StrictMode mounts twice. Retries would add more.
    expect(requests.filter((request) => request.route === "GET /lists/gone").length).toBeLessThanOrEqual(2)
  })
})

describe("creating", () => {
  it("creates the first list and opens it", async () => {
    const { requests } = backend([])
    openApp("/")
    await userEvent.click(await screen.findByRole("button", { name: "Create a list" }))
    await userEvent.type(await screen.findByLabelText("Name"), "  Groceries ")
    await userEvent.click(screen.getByRole("button", { name: "Create list" }))

    expect(await screen.findByRole("heading", { name: "Groceries" })).toBeTruthy()
    expect(await screen.findByRole("link", { name: /Groceries/ })).toBeTruthy()
    expect(window.location.pathname).toBe("/lists/Groceries")
    expect(requests.find((request) => request.route === "POST /lists")?.body).toEqual({ title: "Groceries" })
  })

  it("keeps the dialog and the name when creating fails", async () => {
    const { server } = backend([])
    openApp("/")
    await userEvent.click(await screen.findByRole("button", { name: "Create a list" }))
    server.failing = true
    await userEvent.type(await screen.findByLabelText("Name"), "Groceries")
    await userEvent.click(screen.getByRole("button", { name: "Create list" }))

    expect(await screen.findByText("Could not create the list. Please try again.")).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Groceries")
  })

  it("adds an item, updates the card and empties the field", async () => {
    backend([makeList("Groceries")])
    openApp("/lists/Groceries")
    const field = await screen.findByLabelText<HTMLInputElement>("Add an item")
    await userEvent.type(field, "Milk{Enter}")

    expect(await screen.findByRole("button", { name: "Mark as done: Milk" })).toBeTruthy()
    expect(await screen.findByRole("link", { name: /0 of 1/ })).toBeTruthy()
    await waitFor(() => expect(field.value).toBe(""))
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
    expect(screen.getByRole("link", { name: /0 of 2/ })).toBeTruthy()

    await answer("Milk", true)
    expect(await screen.findByRole("link", { name: /1 of 2/ })).toBeTruthy()
    expect(isDone("Milk")).toBe(true)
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
    expect(await screen.findByRole("link", { name: /1 of 2/ })).toBeTruthy()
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
