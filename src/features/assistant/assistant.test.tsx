import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { errorReply, mockFetch, sseReply } from "@/test/mock-fetch"

// The assistant chat through the real App. Only fetch is fake: POST /assistant/chat/stream answers with the next
// of `answers`, usually a stream made by reply().

const me = { id: "1", email: "sam@example.com", name: "Sam" }
const dates = { createdAt: "2026-12-23T00:00:00Z", updatedAt: "2026-12-23T00:00:00Z" }
const list = { id: "trip", title: "Trip", ownerId: me.id, ...dates }

type Answer = { status: number; body?: unknown } | Response
type Sent = { message: string; conversationId?: string }

// A whole streamed turn, as the server sends it: tool_start and tool_done for each tool, the text, then done.
function reply(text: string, conversationId = "c1", toolCalls: { name: string; ok: boolean }[] = [], pendingActions: unknown[] = []) {
  return sseReply([
    ...toolCalls.flatMap((call) => [
      { event: "tool_start", data: { name: call.name } },
      { event: "tool_done", data: call },
    ]),
    { event: "text", data: { text } },
    { event: "done", data: { conversationId, reply: text, toolCalls, pendingActions } },
  ])
}

// Proposals as the server sends them in `pendingActions`.
const expiresAt = "2026-12-25T10:10:00.000Z"
const shareTrip = { id: "a1", type: "share_list", summary: "Share \"Trip\" with priya@example.com", listId: list.id, listTitle: "Trip", email: "priya@example.com", expiresAt }
const deleteEggs = { id: "a2", type: "delete_item", summary: "Delete \"eggs\" from \"Trip\"", listId: list.id, listTitle: "Trip", itemId: "i1", itemTitle: "eggs", expiresAt }

type Later = () => Promise<Answer>
let requests: { route: string }[] = []
let invites: unknown[] = [] // the pending invites of Trip
const routes = () => requests.map((request) => request.route) // every request but the stream, in order

// Each chat request takes the next answer. A function answer lets a test hold the reply back.
// `actions` answers POST /assistant/actions/:id/confirm and /cancel, by route.
function backend(answers: (Answer | Later)[], items: unknown[] = [], actions: Record<string, Answer | Later> = {}) {
  const sent: Sent[] = []
  invites = []
  requests = mockFetch(({ route, body }) => {
    if (route.startsWith("POST /assistant/actions/")) {
      const answer = actions[route]
      if (!answer) throw new Error(`No answer for ${route}`)
      return typeof answer === "function" ? answer() : answer
    }
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (route === "GET /auth/me") return { status: 200, body: me }
    if (route === "GET /lists") return { status: 200, body: [{ ...list, itemCount: items.length, doneCount: 0, memberCount: 1 }] }
    if (route.endsWith("/invites")) return { status: 200, body: invites }
    if (route === "POST /assistant/chat/stream") {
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

// On a list page the top bar's Assistant button opens the list's panel on its Assistant tab.
async function openListAssistant() {
  await screen.findByRole("heading", { name: "Trip" })
  await userEvent.click((await screen.findAllByRole("button", { name: "Assistant" }))[1])
}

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
    await openListAssistant() // below 1280px a list's panel starts closed
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))
    expect(panel.getByText("open trip")).toBeTruthy()
    expect(panel.getByText("Here is your list.")).toBeTruthy()
  })

  it("on an empty list, offers to fill it and names the list in the message", async () => {
    const sent = backend([reply("Added 8 items.", "c1", [{ name: "add_items", ok: true }])])
    window.history.replaceState(null, "", "/lists/trip")
    render(<App />)
    await openListAssistant()
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))

    expect(await panel.findByText("Need a hand filling it?")).toBeTruthy()
    await userEvent.click(panel.getByRole("button", { name: "Fill this with a packing list for 2 days" }))
    expect(await panel.findByText("Added 8 items.")).toBeTruthy()
    expect(sent[0]).toEqual({ message: "Fill the list “Trip” with a packing list for 2 days" })
  })

})

describe("too many messages (429)", () => {
  // Before the stream starts, as normal JSON, with Retry-After in seconds.
  const tooFast = (seconds: string | null) =>
    new Response(JSON.stringify({ statusCode: 429, message: "Too many requests", error: "Too Many Requests" }), {
      status: 429,
      headers: { "Content-Type": "application/json", ...(seconds === null ? {} : { "Retry-After": seconds }) },
    })

  it("says how long to wait, gives the message back, and sends nothing by itself", async () => {
    const sent = backend([tooFast("12"), reply("Added milk.")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "add milk{Enter}")

    const alert = await drawer.findByRole("alert")
    expect(alert.textContent).toContain("Too many messages")
    expect(within(alert).getByText(/Try again in 12 seconds/, { selector: ".sr-only" })).toBeTruthy()
    expect(within(alert).queryByRole("button")).toBeNull() // no Try again: the message is back in the box
    expect((box() as HTMLTextAreaElement).value).toBe("add milk")
    expect(within(drawer.getByRole("log")).queryByText("add milk")).toBeNull() // not sent, so no bubble

    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(sent).toHaveLength(1) // nothing resent by itself

    await userEvent.type(box(), "{Enter}") // the user sends it again
    expect(await drawer.findByText("Added milk.")).toBeTruthy()
    expect(sent).toHaveLength(2)
    expect(drawer.queryByRole("alert")).toBeNull()
  })

  it("counts down and goes away when the wait is over", async () => {
    backend([tooFast("1")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "add milk{Enter}")
    expect(await drawer.findByText("Too many messages")).toBeTruthy()

    await waitFor(() => expect(drawer.queryByText("Too many messages")).toBeNull(), { timeout: 2500 })
  })

  it("waits the full minute when Retry-After is missing", async () => {
    backend([tooFast(null)])
    const drawer = await openDrawer()
    await userEvent.type(box(), "add milk{Enter}")

    const alert = await drawer.findByRole("alert")
    expect(within(alert).getByText(/Try again in 60 seconds/, { selector: ".sr-only" })).toBeTruthy()
  })

  it("keeps what you typed in the meantime", async () => {
    const wait = later()
    backend([wait.wait])
    const drawer = await openDrawer()
    await userEvent.type(box(), "add milk{Enter}")
    await userEvent.type(box(), "add eggs") // typed while the first one is on its way
    wait.answer(tooFast("5"))

    expect(await drawer.findByText("Too many messages")).toBeTruthy()
    expect((box() as HTMLTextAreaElement).value).toBe("add eggs")
  })
})

describe("streamed reply", () => {
  const done = (text: string, conversationId = "c1", toolCalls: unknown[] = []) =>
    ({ conversationId, reply: text, toolCalls, pendingActions: [] })

  it("shows the steps and the text as they come, then the final reply in their place", async () => {
    const stream = sseReply([], { end: false })
    backend([stream])
    const drawer = await openDrawer()
    await userEvent.type(box(), "make a list Test with milk{Enter}")
    expect(await drawer.findByText("The assistant is thinking")).toBeTruthy() // nothing came in yet

    stream.send("tool_start", { name: "list_lists" })
    expect(await drawer.findByText("Looking up your lists…")).toBeTruthy()
    expect(drawer.queryByText("The assistant is thinking")).toBeNull()
    stream.send("tool_done", { name: "list_lists", ok: true })
    stream.send("tool_start", { name: "create_list" })
    expect(await drawer.findByText("Looked up your lists")).toBeTruthy()
    expect(drawer.getByText("Creating the list…")).toBeTruthy()
    stream.send("tool_done", { name: "create_list", ok: false })
    stream.send("text", { text: "Let me **che" })
    expect(await drawer.findByText("Let me che")).toBeTruthy() // an open ** is not shown as stars
    stream.send("text", { text: "ck.** " })
    expect(await drawer.findByText("Could not create the list")).toBeTruthy()
    expect((await drawer.findByText("check.")).tagName).toBe("STRONG")
    // The bubble being written is not in the log, so a screen reader does not read every piece.
    expect(within(drawer.getByRole("log")).queryByText("check.")).toBeNull()

    stream.send("done", done("I could not create Test. (reply cut short)", "c1", [{ name: "create_list", ok: false }]))
    stream.cut()
    const log = within(drawer.getByRole("log"))
    expect(await log.findByText("I could not create Test. (reply cut short)")).toBeTruthy() // done.reply wins
    expect(drawer.queryByText("check.")).toBeNull()
    expect(drawer.queryByText("Looked up your lists")).toBeNull() // the steps make way for the chips
    expect(drawer.getByText("Could not create")).toBeTruthy()
  })

  it("an error event shows the card with Try again", async () => {
    const sent = backend([sseReply([{ event: "error", data: { message: "Model failed" } }]), reply("Added milk.")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "add milk{Enter}")

    const alert = await drawer.findByRole("alert")
    expect(alert.textContent).toContain("The assistant failed")
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }))
    expect(await drawer.findByText("Added milk.")).toBeTruthy()
    expect(sent).toHaveLength(2)
  })

  it("a dropped connection is never sent again, and the conversation goes on", async () => {
    const stream = sseReply([], { end: false })
    const sent = backend([reply("Hi.", "c1"), stream, reply("Yes, Test is there.", "c1")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "hello{Enter}")
    await drawer.findByText("Hi.")

    await userEvent.type(box(), "make a list Test{Enter}")
    stream.send("tool_start", { name: "create_list" })
    await drawer.findByText("Creating the list…")
    stream.cut() // no done, no error

    const alert = await drawer.findByRole("alert")
    expect(alert.textContent).toContain("Connection lost")
    expect(within(alert).queryByRole("button")).toBeNull() // no Try again: the tools would run twice
    expect(sent).toHaveLength(2)

    await userEvent.type(box(), "is it there?{Enter}")
    expect(await drawer.findByText("Yes, Test is there.")).toBeTruthy()
    expect(sent[2]).toEqual({ message: "is it there?", conversationId: "c1" })
  })

  it("after a 401 before the stream, refreshes once and sends once more", async () => {
    const sent = backend([errorReply(401, "Invalid or expired access token"), reply("Hi.")])
    const drawer = await openDrawer()
    const before = routes().length
    await userEvent.type(box(), "hello{Enter}")

    expect(await drawer.findByText("Hi.")).toBeTruthy()
    expect(routes().slice(before)).toEqual(["POST /assistant/chat/stream", "POST /auth/refresh", "POST /assistant/chat/stream"])
    expect(sent).toEqual([{ message: "hello" }, { message: "hello" }])
  })

  it("New chat during a stream drops what is still coming", async () => {
    const stream = sseReply([], { end: false })
    backend([stream, reply("Fresh start.", "c9")])
    const drawer = await openDrawer()
    await userEvent.type(box(), "slow one{Enter}")
    stream.send("text", { text: "Working on" })
    await drawer.findByText("Working on")

    await userEvent.click(drawer.getByRole("button", { name: "New chat" }))
    expect(drawer.queryByText("Working on")).toBeNull()
    expect(drawer.getByText("What should we do?")).toBeTruthy()
    await userEvent.type(box(), "start{Enter}")
    expect(await drawer.findByText("Fresh start.")).toBeTruthy()
  })
})

describe("confirm cards", () => {
  const ok = (link: string | null = null): Answer => ({ status: 200, body: { message: "Done", link } })
  const card = (drawer: ReturnType<typeof within>, name: string) => within(drawer.getByRole("region", { name }))

  it("shows a share from the server's fields, does nothing until Confirm, and People shows the invite", async () => {
    backend([reply("Shall I share it?", "c1", [{ name: "share_list", ok: true }], [shareTrip])], [], {
      "POST /assistant/actions/a1/confirm": () => {
        invites = [{ id: "v1", email: "priya@example.com", kind: "account", expiresAt, createdAt: expiresAt }]
        return Promise.resolve(ok())
      },
    })
    window.history.replaceState(null, "", "/lists/trip")
    render(<App />)
    await openListAssistant()
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))
    await userEvent.type(box(), "share Trip with priya@example.com{Enter}")
    await panel.findByText("Shall I share it?")

    const share = card(panel, "Share Trip?")
    // The email reads as one, but is drawn as two pieces, so a long one breaks before the "@" (jsdom draws no lines,
    // so only the pieces are checked here; the wrapping itself was checked in Chrome)
    const name = share.getByText("priya").parentElement!
    expect(name.textContent).toBe("priya@example.com")
    expect([...name.children].map((piece) => piece.textContent)).toEqual(["priya", "@example.com"])
    expect(panel.queryByText(/^(Created|Added|Updated)$/)).toBeNull() // a proposal gets a card, not a chip
    expect(routes().filter((route) => route.startsWith("POST /assistant/actions"))).toEqual([]) // nothing done yet

    await userEvent.click(share.getByRole("button", { name: "Confirm share" }))
    const result = await share.findByRole("status")
    expect(result.textContent).toContain("Invite sent. priya@example.com sees the list after accepting it.")
    expect(document.activeElement).toBe(result) // the button is gone, the focus is on what happened
    expect(share.queryByRole("button")).toBeNull()

    await userEvent.click(screen.getByRole("tab", { name: "People" }))
    const people = within(await screen.findByRole("tabpanel", { name: "People" }))
    expect(await people.findByText("priya@example.com")).toBeTruthy()
    expect(people.getByText("Pending")).toBeTruthy()
  })

  it("shows a one-time link when the email has no account yet", async () => {
    backend([reply("Shall I share it?", "c1", [], [shareTrip])], [], {
      "POST /assistant/actions/a1/confirm": ok("http://localhost:5173/invite/abc"),
    })
    const drawer = await openDrawer()
    await userEvent.type(box(), "share Trip with priya@example.com{Enter}")
    await userEvent.click(await drawer.findByRole("button", { name: "Confirm share" }))

    const link = await drawer.findByRole("textbox", { name: "Invite link for priya@example.com" })
    expect((link as HTMLInputElement).value).toBe("http://localhost:5173/invite/abc")
    expect(drawer.getByRole("button", { name: "Copy" })).toBeTruthy()
  })

  it("Cancel changes nothing, and a quick double click sends one request", async () => {
    backend([reply("Delete eggs?", "c1", [], [deleteEggs])], [], { "POST /assistant/actions/a2/cancel": { status: 204 } })
    const drawer = await openDrawer()
    await userEvent.type(box(), "delete eggs{Enter}")

    const remove = await waitForCard(drawer, "Delete eggs?")
    expect(remove.getByText("From Trip. This cannot be undone.")).toBeTruthy()
    await userEvent.dblClick(remove.getByRole("button", { name: "Cancel" }))
    expect((await remove.findByRole("status")).textContent).toBe("Cancelled. Nothing was changed.")
    expect(routes().filter((route) => route.startsWith("POST /assistant/actions"))).toEqual(["POST /assistant/actions/a2/cancel"])
  })

  it("says when an action has expired, and shows other errors from the server", async () => {
    const second = { ...shareTrip, id: "a3", email: "rahul@example.com" }
    backend([reply("Two shares.", "c1", [], [shareTrip, second])], [], {
      "POST /assistant/actions/a1/confirm": errorReply(404, "Action not found or expired"),
      "POST /assistant/actions/a3/confirm": errorReply(409, "Already a member"),
    })
    const drawer = await openDrawer()
    await userEvent.type(box(), "share Trip with priya@example.com and rahul@example.com{Enter}")
    await drawer.findByText("Two shares.")

    const [first, other] = drawer.getAllByRole("region", { name: "Share Trip?" }).map((region) => within(region))
    await userEvent.click(first.getByRole("button", { name: "Confirm share" }))
    await userEvent.click(other.getByRole("button", { name: "Confirm share" }))
    expect((await first.findByRole("status")).textContent).toBe("This request has expired. Ask again if you still want it.")
    expect((await other.findByRole("status")).textContent).toBe("Could not do it: Already a member")
  })

  it("keeps a card's result when the chat moves from the drawer to a list's Assistant tab", async () => {
    backend([reply("Delete eggs?", "c1", [], [deleteEggs])], [], { "POST /assistant/actions/a2/confirm": ok() })
    const drawer = await openDrawer()
    await userEvent.type(box(), "delete eggs{Enter}")
    await userEvent.click(await drawer.findByRole("button", { name: "Delete" }))
    await drawer.findByText("Deleted eggs.")

    await userEvent.click(drawer.getByRole("button", { name: "Close assistant" }))
    await userEvent.click(screen.getAllByRole("link", { name: /Trip/ })[0])
    await openListAssistant()
    const panel = within(await screen.findByRole("tabpanel", { name: "Assistant" }))
    expect(panel.getByText("Deleted eggs.")).toBeTruthy()
    expect(panel.queryByRole("button", { name: "Delete" })).toBeNull()
  })
})

async function waitForCard(drawer: ReturnType<typeof within>, name: string) {
  return within(await drawer.findByRole("region", { name }))
}
