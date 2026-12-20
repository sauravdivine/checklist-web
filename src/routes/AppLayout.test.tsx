import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { mockFetch } from "@/test/mock-fetch"

const dates = { createdAt: "2026-12-19T00:00:00Z", updatedAt: "2026-12-19T00:00:00Z" }
const list = { id: "trip", title: "Trip", ownerId: "1", ...dates }

function openApp(path: string) {
  mockFetch(({ route }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (route === "GET /auth/me") return { status: 200, body: { id: "1", email: "sam@example.com", name: "Sam" } }
    if (route === "GET /lists") return { status: 200, body: [{ ...list, itemCount: 5, doneCount: 2 }] }
    return { status: 200, body: { ...list, items: [] } }
  })
  window.history.replaceState(null, "", path)
  render(<App />)
}

const assistantButton = () => screen.findAllByRole("button", { name: "Assistant" })

beforeEach(() => {
  setAccessToken(null)
  Element.prototype.scrollIntoView = vi.fn() // jsdom has no layout, so no scrolling
})

describe("assistant on home", () => {
  it.each([
    { from: "side menu", index: 0 },
    { from: "top bar", index: 1 },
  ])("opens as a drawer from the $from and closes again", async ({ index }) => {
    openApp("/")
    await userEvent.click((await assistantButton())[index])
    expect(await screen.findByRole("dialog", { name: "Assistant" })).toBeTruthy()

    await userEvent.click(screen.getByRole("button", { name: "Close assistant" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

describe("panel next to a list", () => {
  it("starts on the assistant, and the top bar button closes and opens it", async () => {
    openApp("/lists/trip")
    await screen.findByRole("heading", { name: "Trip" })
    expect(screen.getByRole("tab", { name: "Assistant", selected: true })).toBeTruthy()

    const topBar = (await assistantButton())[1]
    await userEvent.click(topBar)
    expect(screen.queryByRole("tablist")).toBeNull()
    expect(topBar.getAttribute("aria-expanded")).toBe("false")

    await userEvent.click(topBar)
    expect(screen.getByRole("tab", { name: "Assistant", selected: true })).toBeTruthy()
  })

  it("Share opens the People tab, also when the panel is closed", async () => {
    openApp("/lists/trip")
    await screen.findByRole("heading", { name: "Trip" })
    await userEvent.click((await assistantButton())[1])
    await userEvent.click(screen.getByRole("button", { name: "Share" }))

    expect(screen.getByRole("tab", { name: "People", selected: true })).toBeTruthy()
  })
})

// jsdom has no CSS, so the phone bar is always there. The sizes were checked in Chrome.
describe("phone menu", () => {
  const openMenu = async () => {
    await userEvent.click(await screen.findByRole("button", { name: "Open menu" }))
    return within(await screen.findByRole("dialog", { name: "Menu" }))
  }

  it("closes when you go to another page", async () => {
    openApp("/lists/trip")
    const menu = await openMenu()
    await userEvent.click(menu.getByRole("link", { name: "All lists" }))

    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("is replaced by the assistant, and the focus is not lost after closing that", async () => {
    openApp("/")
    const menu = await openMenu()
    await userEvent.click(menu.getByRole("button", { name: "Assistant" }))
    expect(await screen.findByRole("dialog", { name: "Assistant" })).toBeTruthy()
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull()

    await userEvent.click(screen.getByRole("button", { name: "Close assistant" }))
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Assistant"))
  })
})

describe("placeholders", () => {
  it.each([
    ["button", "Shared with me", "Shared with me: coming soon."],
    ["button", /^Inbox/, "Inbox: coming soon."],
    ["button", "Notifications, 2 unread", "Notifications: coming soon."],
    ["button", "Mine", "Filtering lists: coming soon."],
    ["button", "Sort: newest first", "Sorting lists: coming soon."],
    ["button", "See all", "Activity: coming soon."],
    ["button", "Send", "The assistant: coming soon."],
  ])("%s %s says it is coming soon", async (role, name, message) => {
    openApp("/")
    await userEvent.click(await screen.findByRole(role, { name }))
    expect(await screen.findByText(message)).toBeTruthy()
  })

  it("search says so on Enter", async () => {
    openApp("/")
    await userEvent.type(await screen.findByRole("searchbox"), "milk{Enter}")
    expect(await screen.findByText("Search: coming soon.")).toBeTruthy()
  })
})

it("counts what is left to do from the real lists", async () => {
  openApp("/")
  const today = within(await screen.findByRole("complementary", { name: "Today" }))
  await waitFor(() => expect(today.getByText("Left to do").nextSibling?.textContent).toBe("3"))
})

it("switches the theme from the side menu, with the mouse and the arrow keys", async () => {
  localStorage.clear()
  document.documentElement.classList.remove("dark")
  openApp("/")
  await userEvent.click(await screen.findByRole("radio", { name: "Dark" }))
  expect(document.documentElement.classList.contains("dark")).toBe(true)

  await userEvent.click(screen.getByRole("radio", { name: "Dark" })) // already dark: nothing changes
  expect(document.documentElement.classList.contains("dark")).toBe(true)

  await userEvent.keyboard("{ArrowLeft>}") // ">" holds the key: Radix moves the focus a moment after the press
  await waitFor(() => expect(document.documentElement.classList.contains("dark")).toBe(false))
})
