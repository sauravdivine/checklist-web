import { StrictMode } from "react"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { mockFetch } from "@/test/mock-fetch"

// The chips All · Mine · Shared, the Shared with me page and their empty states, through the real App. Only fetch is fake.

const me = { id: "1", email: "sam@example.com", name: "Sam" }
const dates = { createdAt: "2026-12-22T00:00:00Z", updatedAt: "2026-12-22T00:00:00Z" }
const list = (title: string, ownerId: string, memberCount: number) => ({
  id: title,
  title,
  ownerId,
  itemCount: 0,
  doneCount: 0,
  memberCount,
  ...dates,
})

function backend(lists = [list("Groceries", "1", 1), list("Goa trip", "2", 2), list("Chores", "1", 3)]) {
  mockFetch(({ route }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (route === "GET /auth/me") return { status: 200, body: me }
    if (route === "GET /invites") return { status: 200, body: [] }
    if (route.endsWith("/invites")) return { status: 200, body: [] }
    if (route.startsWith("GET /lists/")) {
      const found = lists.find((item) => route.endsWith(`/${item.id}`))!
      return { status: 200, body: { ...found, items: [], members: [{ ...me, role: "owner" }] } }
    }
    return { status: 200, body: lists }
  })
}

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

const rowTitles = () =>
  within(screen.getByRole("region", { name: /^All lists|^Matching lists/ }))
    .queryAllByRole("link")
    .map((link) => link.textContent?.match(/^.(.+?)\d/)?.[1])
const chip = (name: string) => screen.getByRole("button", { name })

beforeEach(() => {
  setAccessToken(null)
  Element.prototype.scrollIntoView = vi.fn()
})

describe("the chips All · Mine · Shared", () => {
  it("filter the rows, change the address, and leave the cards alone", async () => {
    backend()
    openApp("/")
    await screen.findByRole("region", { name: "All lists 3" })

    await userEvent.click(chip("Shared"))
    expect(rowTitles()).toEqual(["Goa trip", "Chores"]) // shared with me, and shared by me
    expect(screen.getByRole("region", { name: "All lists 2" })).toBeTruthy()
    expect(chip("Shared").getAttribute("aria-pressed")).toBe("true")
    expect(window.location.search).toBe("?show=shared")
    expect(within(screen.getByRole("list", { name: "Newest lists" })).getAllByRole("link")).toHaveLength(3)

    await userEvent.click(chip("Mine"))
    expect(rowTitles()).toEqual(["Groceries", "Chores"])

    await userEvent.click(chip("All"))
    expect(window.location.search).toBe("")
    expect(rowTitles()).toEqual(["Groceries", "Goa trip", "Chores"])
  })

  it("Back undoes a chip", async () => {
    backend()
    openApp("/")
    await screen.findByRole("region", { name: "All lists 3" })
    await userEvent.click(chip("Mine"))
    window.history.back()

    expect(await screen.findByRole("region", { name: "All lists 3" })).toBeTruthy()
  })

  it("search works inside the chip, and typing keeps the chip", async () => {
    backend()
    openApp("/?show=mine")
    await userEvent.type(await screen.findByRole("searchbox", { name: "Search lists" }), "o")

    expect(new URLSearchParams(window.location.search).get("show")).toBe("mine")
    expect(rowTitles()).toEqual(["Groceries", "Chores"]) // "Goa trip" has an o, but is not mine
  })

  it("a chip with nothing in it says so, and Show all lists goes back", async () => {
    backend([list("Groceries", "1", 1)])
    openApp("/?show=shared")

    expect(await screen.findByText("No shared lists")).toBeTruthy()
    expect(screen.getByText("Lists you share, or that others share with you, show up under Shared.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Show all lists" }))
    expect(rowTitles()).toEqual(["Groceries"])
  })

  it("an unknown ?show= is All", async () => {
    backend()
    openApp("/?show=banana")
    expect(await screen.findByRole("region", { name: "All lists 3" })).toBeTruthy()
    expect(chip("All").getAttribute("aria-pressed")).toBe("true")
  })
})

describe("search with no results", () => {
  it("says so, and the clear button empties the box", async () => {
    backend()
    openApp("/?q=bananas")

    expect(await screen.findByText("No lists match “bananas”")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))
    expect(rowTitles()).toEqual(["Groceries", "Goa trip", "Chores"])
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search lists" }))
  })
})

describe("the Shared with me page", () => {
  it("shows only lists someone else owns, and is the current page in the menu", async () => {
    backend()
    openApp("/")
    await screen.findByRole("region", { name: "All lists 3" })
    await userEvent.click(screen.getByRole("link", { name: "Shared with me" }))

    expect(await screen.findByRole("heading", { level: 1, name: "Shared with me" })).toBeTruthy()
    expect(window.location.pathname).toBe("/shared")
    const shared = screen.getByRole("list", { name: "Lists shared with me" })
    expect(within(shared).getAllByRole("link").map((link) => link.textContent)).toEqual([
      expect.stringContaining("Goa trip"),
    ])
    expect(screen.getByRole("link", { name: "Shared with me" }).getAttribute("aria-current")).toBe("page")
  })

  it("when empty, explains it, and Share one of your lists opens the People tab of my newest list", async () => {
    backend([list("Groceries", "1", 1)])
    openApp("/shared")

    expect(await screen.findByRole("heading", { name: "Nothing shared with you yet" })).toBeTruthy()
    expect(screen.getByText(/When someone shares a list with/).textContent).toContain("sam@example.com")
    await userEvent.click(screen.getByRole("button", { name: "Share one of your lists" }))

    expect(window.location.pathname).toBe("/lists/Groceries")
    expect(await screen.findByRole("tab", { name: "People", selected: true })).toBeTruthy()
  })
})

it("counts the shared lists on the Today panel, both ways", async () => {
  backend()
  openApp("/")
  const today = await screen.findByRole("complementary", { name: "Today" })
  const shared = within(today).getByText("Shared lists").parentElement!
  // Goa trip (shared with me) and Chores (I shared it)
  await waitFor(() => expect(shared.textContent).toBe("Shared lists2"))
})
