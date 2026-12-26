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
    if (route === "GET /lists") return { status: 200, body: [{ ...list, itemCount: 5, doneCount: 2, memberCount: 1 }] }
    if (route.endsWith("/invites")) return { status: 200, body: [] } // the inbox and a list's invites
    return { status: 200, body: { ...list, items: [], members: [{ id: "1", email: "sam@example.com", name: "Sam", role: "owner" }] } }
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

  it("stays open when you click the page behind it", async () => {
    openApp("/")
    await userEvent.click((await assistantButton())[1])
    await screen.findByRole("dialog", { name: "Assistant" })

    await userEvent.click(screen.getByText("Hello Sam!"))
    expect(screen.getByRole("dialog", { name: "Assistant" })).toBeTruthy()
    await userEvent.keyboard("{Escape}") // Esc and the X still close it
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

// From 1280px. jsdom has no matchMedia, so these tests say the screen is wide.
describe("home on a wide screen", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  })

  it("always shows the assistant in a panel; the Assistant buttons only put the cursor in it", async () => {
    openApp("/")
    const panel = within(await screen.findByRole("complementary", { name: "Assistant and activity" }))
    expect(panel.getByRole("tab", { name: "Assistant", selected: true })).toBeTruthy()
    expect(panel.queryByRole("tab", { name: "People" })).toBeNull()

    await userEvent.click(panel.getByRole("tab", { name: "Activity" }))
    expect(panel.getByText("Recent activity")).toBeTruthy()
    expect(panel.getByText("Sample data")).toBeTruthy()

    for (const button of await assistantButton()) {
      await userEvent.click(button)
      expect(screen.queryByRole("dialog")).toBeNull()
      expect(panel.getByRole("tab", { name: "Assistant", selected: true })).toBeTruthy()
      expect(document.activeElement).toBe(panel.getByRole("textbox", { name: "Message the assistant" }))
    }
  })

  it("a list has its own panel on the right, opening on People", async () => {
    openApp("/lists/trip")
    await screen.findByRole("heading", { name: "Trip" })
    expect(screen.queryByRole("complementary", { name: "Assistant and activity" })).toBeNull()
    const panel = within(screen.getByRole("complementary", { name: "List panel" }))
    expect(panel.getByRole("tab", { name: "People", selected: true })).toBeTruthy()
    expect(screen.queryByRole("dialog")).toBeNull() // on the right, not sliding in
  })
})

// Below 1280px (jsdom has no matchMedia, so these tests get the narrow layout): the panel slides in over the list.
describe("panel next to a list, below 1280px", () => {
  const openList = async () => {
    openApp("/lists/trip")
    await screen.findByRole("heading", { name: "Trip" })
  }

  it("starts closed; the top bar button opens it on the assistant, then closes it", async () => {
    await openList()
    expect(screen.queryByRole("dialog")).toBeNull() // the list has the room
    expect(screen.queryByRole("tablist")).toBeNull()

    const topBar = (await assistantButton())[1]
    await userEvent.click(topBar)
    const panel = within(screen.getByRole("dialog", { name: "List panel" }))
    expect(panel.getByRole("tab", { name: "Assistant", selected: true })).toBeTruthy()
    expect(document.activeElement).toBe(panel.getByRole("textbox", { name: "Message the assistant" }))

    await userEvent.click(topBar) // not modal: the button behind still works, and closes it
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(topBar.getAttribute("aria-expanded")).toBe("false")
  })

  it("Share opens it on People; Esc closes it and the focus goes back to Share", async () => {
    await openList()
    const share = screen.getByRole("button", { name: "Share" })
    await userEvent.click(share)
    const panel = within(screen.getByRole("dialog", { name: "List panel" }))
    expect(panel.getByRole("tab", { name: "People", selected: true })).toBeTruthy()

    await userEvent.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(document.activeElement).toBe(share)
  })

  it("stays open while you use the list, until its X", async () => {
    await openList()
    await userEvent.click(screen.getByRole("button", { name: "Share" }))
    await userEvent.click(screen.getByRole("heading", { name: "Trip" }))
    expect(screen.getByRole("dialog", { name: "List panel" })).toBeTruthy()

    await userEvent.click(screen.getByRole("button", { name: "Close panel" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("Share switches to People when the panel is already open on the assistant", async () => {
    await openList()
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
    ["button", "Sort: newest first", "Sorting lists: coming soon."],
  ])("%s %s says it is coming soon", async (role, name, message) => {
    openApp("/")
    await userEvent.click(await screen.findByRole(role, { name }))
    expect(await screen.findByText(message)).toBeTruthy()
  })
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
