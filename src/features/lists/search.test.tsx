import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { mockFetch } from "@/test/mock-fetch"

// Searching the lists on home, through the real App. Only fetch is fake.

const user = { id: "1", email: "sam@example.com", name: "Sam" }
const lists = ["Milk run", "Weekend trip", "Books", "Garden", "Oat milk"].map((title) => ({
  id: title,
  title,
  ownerId: user.id,
  itemCount: 0,
  memberCount: 1,
  doneCount: 0,
  createdAt: "2026-12-19T00:00:00Z",
  updatedAt: "2026-12-19T00:00:00Z",
}))

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  render(<App />)
}

const searchBox = () => screen.findByRole<HTMLInputElement>("searchbox", { name: "Search lists" })
const rows = async (heading: string) =>
  within(await screen.findByRole("region", { name: heading }))
    .queryAllByRole("link")
    .map((link) => link.getAttribute("href"))

const MILK = ["/lists/Milk run", "/lists/Oat milk"]

beforeEach(() => {
  setAccessToken(null)
  mockFetch(async ({ route }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (route === "GET /auth/me") return { status: 200, body: user }
    if (route === "GET /lists") return { status: 200, body: lists }
    if (route.endsWith("/invites")) return { status: 200, body: [] }
    return { status: 200, body: { ...lists[2], items: [], members: [{ ...user, role: "owner" }] } }
  })
})

describe("searching lists on home", () => {
  it("filters all lists while typing, hides the cards and keeps the text in the address", async () => {
    openApp("/")
    expect(await rows("All lists 5")).toHaveLength(5)
    const historyLength = window.history.length

    await userEvent.type(await searchBox(), "milk")
    expect(await rows("Matching lists 2")).toEqual(MILK)
    expect(screen.queryByRole("list", { name: "Newest lists" })).toBeNull()
    expect(screen.getByText("2 lists found")).toBeTruthy()
    expect(window.location.search).toBe("?q=milk")
    expect(window.history.length).toBe(historyLength) // no entry per letter

    await userEvent.clear(await searchBox())
    expect(await rows("All lists 5")).toHaveLength(5)
    expect(screen.getByRole("list", { name: "Newest lists" })).toBeTruthy()
    expect(window.location.search).toBe("")
  })

  it("starts from the address, so a refresh keeps the search", async () => {
    openApp("/?q=milk")
    expect((await searchBox()).value).toBe("milk")
    expect(await rows("Matching lists 2")).toEqual(MILK)
  })

  it("says when nothing matches, and Clear search brings the lists back", async () => {
    openApp("/?q=xyz")
    expect(await screen.findByText("No lists match “xyz”.")).toBeTruthy()

    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))
    expect(await rows("All lists 5")).toHaveLength(5)
    expect(document.activeElement).toBe(await searchBox())
  })
})

it("searches from a list page with Enter", async () => {
  openApp("/lists/Books")
  await userEvent.type(await searchBox(), "milk")
  expect(window.location.pathname).toBe("/lists/Books")

  await userEvent.type(await searchBox(), "{Enter}")
  expect(await rows("Matching lists 2")).toEqual(MILK)
  expect((await searchBox()).value).toBe("milk")
})
