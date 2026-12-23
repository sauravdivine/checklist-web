import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// The assistant chat through the real App. Only fetch is fake: POST /assistant/chat answers with `answer`.

const me = { id: "1", email: "sam@example.com", name: "Sam" }
const dates = { createdAt: "2026-12-23T00:00:00Z", updatedAt: "2026-12-23T00:00:00Z" }
const list = { id: "trip", title: "Trip", ownerId: me.id, ...dates }

type Answer = { status: number; body?: unknown }
type Sent = { message: string; conversationId?: string }

const reply = (text: string, conversationId = "c1", toolCalls: unknown[] = []): Answer => ({
  status: 200,
  body: { conversationId, reply: text, toolCalls },
})

// Each chat request takes the next answer. A function answer lets a test hold the reply back.
function backend(answers: (Answer | (() => Promise<Answer>))[], items: unknown[] = []) {
  const sent: Sent[] = []
  mockFetch(({ route, body }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (route === "GET /auth/me") return { status: 200, body: me }
    if (route === "GET /lists") return { status: 200, body: [{ ...list, itemCount: items.length, doneCount: 0, memberCount: 1 }] }
    if (route.endsWith("/invites")) return { status: 200, body: [] }
    if (route === "POST /assistant/chat") {
      sent.push(body as Sent)
      const next = answers.shift()
      if (!next) throw new Error("No answer left")
      return typeof next === "function" ? next() : next
    }
    return { status: 200, body: { ...list, items, members: [{ ...me, role: "owner" }] } }
  })
  return sent
}

function later() {
  let answer!: (value: Answer) => void
  const promise = new Promise<Answer>((resolve) => (answer = resolve))
  return { wait: () => promise, answer }
}

async function openDrawer(path = "/") {
  window.history.replaceState(null, "", path)
  render(<App />)
  await userEvent.click((await screen.findAllByRole("button", { name: "Assistant" }))[0])
  return within(await screen.findByRole("dialog", { name: "Assistant" }))
}

const box = () => screen.getByRole("textbox", { name: "Message the assistant" })

beforeEach(() => {
  setAccessToken(null)
  Element.prototype.scrollIntoView = vi.fn()
})

describe("assistant chat", () => {
  it("sends with Enter, shows the reply, and keeps the conversation id for the next message", async () => {
    const sent = backend([
      reply("Created “Test” with milk and eggs.", "c1", [{ name: "create_list", ok: true }, { name: "list_lists", ok: true }]),
      reply("Ticked eggs.", "c1", [{ name: "set_item_done", ok: true }]),
    ])
    const drawer = await openDrawer()
    expect(document.activeElement).toBe(box()) // opened to type, so the focus starts in the box

    await userEvent.type(box(), "make a list called Test{Shift>}{Enter}{/Shift}with milk and eggs{Enter}")
    expect(await drawer.findByText("Created “Test” with milk and eggs.")).toBeTruthy()
    expect(sent[0]).toEqual({ message: "make a list called Test\nwith milk and eggs" }) // Shift+Enter: a new line
    expect(drawer.getByText("Created")).toBeTruthy() // the chip of create_list; list_lists changes nothing, no chip
    expect(drawer.getAllByText(/^(Created|Added|Updated)$/)).toHaveLength(1)
    expect((box() as HTMLTextAreaElement).value).toBe("")

    await userEvent.type(box(), "mark eggs as done{Enter}")
    expect(await drawer.findByText("Ticked eggs.")).toBeTruthy()
    expect(sent[1]).toEqual({ message: "mark eggs as done", conversationId: "c1" })
  })

  it("shows **bold** from the model as bold, not with stars", async () => {
    backend([reply("Marked **eggs** as done in **Test**.")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "mark eggs as done{Enter}")

    expect((await drawer.findByText("eggs")).tagName).toBe("STRONG")
    expect(drawer.getByText("Test").tagName).toBe("STRONG")
    expect(drawer.queryByText(/\*\*/)).toBeNull()
  })

  it("shows that it is thinking, and sends one message at a time", async () => {
    const held = later()
    const sent = backend([held.wait])
    const drawer = await openDrawer()

    await userEvent.type(box(), "what is left?{Enter}")
    expect(await drawer.findByRole("status")).toHaveProperty("textContent", "The assistant is thinking")
    await userEvent.type(box(), "and now?{Enter}") // typing is fine, sending waits
    expect(drawer.getByRole("button", { name: "Send" })).toHaveProperty("disabled", true)
    expect(sent).toHaveLength(1)

    held.answer(reply("Two items are left."))
    expect(await drawer.findByText("Two items are left.")).toBeTruthy()
    expect(drawer.queryByText("The assistant is thinking")).toBeNull()
    expect((box() as HTMLTextAreaElement).value).toBe("and now?")
  })

  it("Try again sends the same message once more, without a second bubble", async () => {
    const sent = backend([errorReply(500, "Internal server error"), reply("Added milk.")])
    const drawer = await openDrawer()

    await userEvent.type(box(), "add milk{Enter}")
    const alert = await drawer.findByRole("alert")
    expect(alert.textContent).toContain("The assistant is unavailable")

    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }))
    expect(await drawer.findByText("Added milk.")).toBeTruthy()
    expect(drawer.queryByRole("alert")).toBeNull()
    expect(sent).toEqual([{ message: "add milk" }, { message: "add milk" }])
    expect(drawer.getAllByText("add milk")).toHaveLength(1)
  })

  it("says when the server started a new conversation", async () => {
    backend([reply("Hi.", "c1"), reply("Which list?", "c2")])
    const drawer = await openDrawer()

    await userEvent.type(box(), "hello{Enter}")
    await drawer.findByText("Hi.")
    expect(drawer.queryByText(/new conversation/)).toBeNull()
    await userEvent.type(box(), "mark that as done{Enter}")
    expect(await drawer.findByText(/This is a new conversation/)).toBeTruthy()
  })

  it("New chat starts over, and a late reply of the old chat is dropped", async () => {
    const held = later()
    const sent = backend([reply("Hi.", "c1"), held.wait, reply("Fresh start.", "c9")])
    const drawer = await openDrawer()

    await userEvent.type(box(), "hello{Enter}")
    await drawer.findByText("Hi.")
    await userEvent.type(box(), "slow one{Enter}")
    await userEvent.click(drawer.getByRole("button", { name: "New chat" }))

    expect(drawer.queryByText("hello")).toBeNull()
    expect(drawer.getByText("What should we do?")).toBeTruthy()
    held.answer(reply("Too late.", "c1"))
    await userEvent.type(box(), "start{Enter}")
    expect(await drawer.findByText("Fresh start.")).toBeTruthy()
    expect(drawer.queryByText("Too late.")).toBeNull()
    expect(sent[2]).toEqual({ message: "start" }) // no conversationId: a new conversation
  })

  it("keeps the chat from the home drawer in the list page's Assistant tab", async () => {
    backend([reply("Here is your list.")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "open trip{Enter}")
    await drawer.findByText("Here is your list.")

    await userEvent.click(drawer.getByRole("button", { name: "Close assistant" }))
    await userEvent.click(screen.getAllByRole("link", { name: /Trip/ })[0])
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))
    expect(panel.getByText("open trip")).toBeTruthy()
    expect(panel.getByText("Here is your list.")).toBeTruthy()
  })

  it("on an empty list, offers to fill it and names the list in the message", async () => {
    const sent = backend([reply("Added 8 items.", "c1", [{ name: "add_items", ok: true }])])
    window.history.replaceState(null, "", "/lists/trip")
    render(<App />)
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))

    expect(await panel.findByText("Need a hand filling it?")).toBeTruthy()
    await userEvent.click(panel.getByRole("button", { name: "Fill this with a packing list for 2 days" }))
    expect(await panel.findByText("Added 8 items.")).toBeTruthy()
    expect(sent[0]).toEqual({ message: "Fill the list “Trip” with a packing list for 2 days" })
  })

  it("Ask the assistant on the Today panel opens the drawer and sends", async () => {
    const sent = backend([reply("Added milk to Trip.")])
    window.history.replaceState(null, "", "/")
    render(<App />)
    const today = within(await screen.findByRole("complementary", { name: "Today" }))

    await userEvent.type(today.getByRole("textbox", { name: "Ask the assistant" }), "add milk to Trip{Enter}")
    const drawer = within(await screen.findByRole("dialog", { name: "Assistant" }))
    expect(await drawer.findByText("Added milk to Trip.")).toBeTruthy()
    expect(sent).toEqual([{ message: "add milk to Trip" }])
    // The open drawer hides the rest of the page from screen readers, so find the box by its label.
    expect((today.getByLabelText("Ask the assistant") as HTMLInputElement).value).toBe("")
  })
})
