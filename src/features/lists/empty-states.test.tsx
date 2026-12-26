import { StrictMode } from "react"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { Item, ListDetail } from "@/features/lists/types"
import { setAccessToken } from "@/lib/api"
import { mockFetch } from "@/test/mock-fetch"

// The empty states of design/empty-*.dc.html, through the real App. Only fetch is fake.

const me = { id: "1", email: "sam@example.com", name: "Sam" }
const dates = { createdAt: "2026-12-22T00:00:00Z", updatedAt: "2026-12-22T00:00:00Z" }
const item = (title: string, done: boolean): Item => ({ id: title, title, done, doneById: done ? me.id : null, ...dates })
const makeList = (title: string, items: Item[] = []): ListDetail => ({
  id: title,
  title,
  ownerId: me.id,
  items,
  members: [{ ...me, role: "owner" }],
  ...dates,
})

function backend(lists: ListDetail[]) {
  const server = { lists }
  const requests = mockFetch(({ route, body }) => {
    const [method, path] = route.split(" ")
    if (path === "/auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (path === "/auth/me") return { status: 200, body: me }
    if (path.endsWith("/invites")) return { status: 200, body: [] }
    if (route === "POST /lists") {
      const list = makeList((body as { title: string }).title)
      server.lists = [list, ...server.lists]
      return { status: 201, body: list }
    }
    if (route === "GET /lists") {
      const summaries = server.lists.map(({ items, members, ...list }) => ({
        ...list,
        itemCount: items.length,
        doneCount: items.filter((one) => one.done).length,
        memberCount: members.length,
      }))
      return { status: 200, body: summaries }
    }
    const list = server.lists.find((one) => path === `/lists/${one.id}`)
    if (method === "GET" && list) return { status: 200, body: list }
    return { status: 404, body: { statusCode: 404, message: "List not found", error: "Not Found" } }
  })
  return { server, requests }
}

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

beforeEach(() => {
  setAccessToken(null)
  Element.prototype.scrollIntoView = vi.fn()
})

describe("home with no lists", () => {
  it("shows the first-list screen, without the header's New list button and without sample data", async () => {
    backend([])
    openApp("/")

    expect(await screen.findByRole("heading", { name: "You have no lists yet" })).toBeTruthy()
    expect(screen.getByText("Let's make your first list")).toBeTruthy()
    expect(screen.getAllByRole("button", { name: "New list" })).toHaveLength(1)
    expect(within(screen.getByRole("list", { name: "How it works" })).getAllByRole("listitem")).toHaveLength(3)
  })

  it("on a wide screen the Activity tab has no sample data on day one", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    backend([])
    openApp("/")
    const panel = within(await screen.findByRole("complementary", { name: "Assistant and activity" }))
    await userEvent.click(panel.getByRole("tab", { name: "Activity" }))

    expect(await panel.findByText("No activity yet")).toBeTruthy()
    expect(panel.queryByText("Sample data")).toBeNull()
  })

  it("a starter list is made with one click and opens", async () => {
    const { requests } = backend([])
    openApp("/")
    await userEvent.click(await screen.findByRole("button", { name: "Weekly groceries" }))

    await waitFor(() => expect(window.location.pathname).toBe("/lists/Weekly%20groceries"))
    expect(requests.find((request) => request.route === "POST /lists")?.body).toEqual({ title: "Weekly groceries" })
  })

  it("Ask the assistant to make one opens the assistant", async () => {
    backend([])
    openApp("/")
    await userEvent.click(await screen.findByRole("button", { name: "Ask the assistant to make one" }))
    expect(await screen.findByRole("dialog", { name: "Assistant" })).toBeTruthy()
  })
})

it("with one list, the empty card spot is a New list button", async () => {
  backend([makeList("Trip")])
  openApp("/")
  const cards = await screen.findByRole("list", { name: "Newest lists" })
  await userEvent.click(within(cards).getByRole("button", { name: "New list" }))
  expect(await screen.findByRole("dialog", { name: "New list" })).toBeTruthy()
})

describe("a list page", () => {
  it("with no items: says so, says only you, and the add box has the focus", async () => {
    backend([makeList("Trip")])
    openApp("/lists/Trip")

    expect(await screen.findByRole("heading", { name: "This list is empty" })).toBeTruthy()
    expect(screen.getByText("No items yet · only you")).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Add an item" })))
  })

  it("with everything ticked: All done!, and Add more items goes to the add box", async () => {
    backend([makeList("Trip", [item("Tent", true), item("Map", true)])])
    openApp("/lists/Trip")

    expect(await screen.findByText("All done!")).toBeTruthy()
    expect(screen.getByText("Every item on Trip is ticked.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Add more items" }))
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Add an item" }))
  })

  it("with something left, no All done!", async () => {
    backend([makeList("Trip", [item("Tent", true), item("Map", false)])])
    openApp("/lists/Trip")
    expect(await screen.findByText("1 of 2 done · only you")).toBeTruthy()
    expect(screen.queryByText("All done!")).toBeNull()
  })

  it("that does not exist: This list isn't here, with a way back", async () => {
    backend([makeList("Trip")])
    openApp("/lists/gone")

    expect(await screen.findByText("This list isn't here")).toBeTruthy()
    await userEvent.click(screen.getByRole("link", { name: "Back to all lists" }))
    expect(window.location.pathname).toBe("/")
  })

  it("People tab when only you are on it: says so, and Share goes to the email box", async () => {
    backend([makeList("Trip")])
    openApp("/lists/Trip")
    await userEvent.click(await screen.findByRole("button", { name: "Share" })) // the list header's Share
    const panel = await screen.findByRole("tabpanel", { name: "People" })

    expect(await within(panel).findByText("Only you are on this list")).toBeTruthy()
    await userEvent.click(within(panel).getByRole("button", { name: "Share" }))
    expect(document.activeElement).toBe(within(panel).getByLabelText("Email to invite"))
  })
})
