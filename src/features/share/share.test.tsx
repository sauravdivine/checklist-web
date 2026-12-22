import { StrictMode } from "react"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import type { Item, ListDetail, Member } from "@/features/lists/types"
import type { InboxInvite, Invite } from "@/features/share/types"
import { setAccessToken } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// The People tab through the real App. Only fetch is fake.

const sam: Member = { id: "1", email: "sam@example.com", name: "Sam", role: "owner" }
const priya: Member = { id: "2", email: "priya@example.com", name: "Priya Nair", role: "member" }
const dates = { createdAt: "2026-12-21T00:00:00Z", updatedAt: "2026-12-21T00:00:00Z" }
const ACCOUNTS = ["priya@example.com", "rahul@example.com"] // emails that have an account
const LINK = "http://localhost:5173/invite/secret-token"

const tent: Item = { id: "tent", title: "Tent", done: true, doneById: priya.id, ...dates }

// One list "Trip". `me` is who is signed in: the owner Sam, or the member Priya.
// `inbox`: invites sent to `me`. `members`: who is in the list at the start.
function backend({ me = sam, invites = [] as Invite[], inbox = [] as InboxInvite[], members = [sam, priya] } = {}) {
  const server = {
    list: { id: "trip", title: "Trip", ownerId: sam.id, items: [tent], members, ...dates } as ListDetail,
    invites,
    inbox,
    left: false,
  }
  const requests = mockFetch(({ route, body }) => {
    const [method, path] = route.split(" ")
    const isOwner = me.id === server.list.ownerId
    if (path === "/auth/refresh") return { status: 200, body: { accessToken: "good" } }
    if (path === "/auth/me") return { status: 200, body: { id: me.id, email: me.email, name: me.name } }
    if (route === "GET /invites") return { status: 200, body: server.inbox }
    if (path.startsWith("/invites/")) {
      const [, , inviteId, action] = path.split("/")
      const invite = server.inbox.find((invite) => invite.id === inviteId)
      if (!invite) return errorReply(404, "Invite not found")
      server.inbox = server.inbox.filter((other) => other !== invite)
      if (action === "decline") return { status: 204 }
      server.list = { ...server.list, members: [...server.list.members, me] }
      return { status: 200, body: { listId: invite.list.id } }
    }
    if (!server.list.members.some((member) => member.id === me.id) && path.startsWith("/lists/trip"))
      return errorReply(404, "List not found")
    if (route === "GET /lists") {
      const { items, ...list } = server.list
      const summary = { ...list, itemCount: items.length, doneCount: 1, memberCount: server.list.members.length }
      const isMember = server.list.members.some((member) => member.id === me.id)
      return { status: 200, body: server.left || !isMember ? [] : [summary] }
    }
    if (route === "GET /lists/trip") return server.left ? errorReply(404, "List not found") : { status: 200, body: server.list }

    if (path === "/lists/trip/invites") {
      if (!isOwner) return errorReply(404, "List not found")
      if (method === "GET") return { status: 200, body: server.invites }
      const email = (body as { email: string }).email
      if (server.list.members.some((member) => member.email === email)) return errorReply(409, "Already a member")
      if (server.invites.some((invite) => invite.email === email)) return errorReply(409, "Already exists")
      const kind = ACCOUNTS.includes(email) ? "account" : "link"
      const invite: Invite = { id: `invite-${email}`, email, kind, expiresAt: dates.createdAt, ...dates }
      server.invites = [...server.invites, invite]
      return { status: 201, body: { ...invite, link: kind === "link" ? LINK : null } }
    }
    const [, , , what, id] = path.split("/")
    if (method === "DELETE" && what === "invites") {
      server.invites = server.invites.filter((invite) => invite.id !== id)
      return { status: 204 }
    }
    if (method === "DELETE" && what === "members") {
      server.list = { ...server.list, members: server.list.members.filter((member) => member.id !== id) }
      if (id === me.id) server.left = true
      return { status: 204 }
    }
    return errorReply(404, "Not found")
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

// The People tab of the open list.
async function openPeople() {
  await userEvent.click(await screen.findByRole("button", { name: "Share" }))
  return screen.findByRole("tabpanel", { name: "People" })
}

async function invite(email: string) {
  const panel = await openPeople()
  const field = within(panel).getByLabelText("Email to invite")
  await userEvent.clear(field)
  await userEvent.type(field, email)
  await userEvent.click(within(panel).getByRole("button", { name: "Invite" }))
  return panel
}

const pendingInvite: Invite = { id: "invite-meera", email: "meera@example.com", kind: "link", expiresAt: dates.createdAt, ...dates }

beforeEach(() => {
  setAccessToken(null)
  Element.prototype.scrollIntoView = vi.fn() // jsdom has no layout, so no scrolling
})

describe("sharing, as the owner", () => {
  it("shows who has access, the pending invites, and names on items", async () => {
    backend({ invites: [pendingInvite] })
    openApp("/lists/trip")

    expect(await screen.findByText(/shared with 1/)).toBeTruthy()
    expect(screen.getByText("Done by Priya")).toBeTruthy()
    const panel = await openPeople()
    expect(within(panel).getByRole("heading", { name: "Share Trip" })).toBeTruthy()
    const rows = await within(panel).findAllByRole("listitem")
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^SYou.*Owner/),
      expect.stringMatching(/Priya Nair.*Member/),
      expect.stringMatching(/meera@example\.com.*Pending/),
    ])
  })

  it("invites someone with an account: the invite shows as pending", async () => {
    backend()
    openApp("/lists/trip")
    const panel = await invite("rahul@example.com")

    expect(await within(panel).findByText("rahul@example.com")).toBeTruthy()
    expect(await screen.findByText("Invite sent to rahul@example.com.")).toBeTruthy()
    expect((within(panel).getByLabelText("Email to invite") as HTMLInputElement).value).toBe("")
  })

  it("invites someone without an account: shows the link once, with Copy", async () => {
    const userEv = userEvent.setup()
    backend()
    openApp("/lists/trip")
    const panel = await invite("new@example.com")

    const link = await within(panel).findByRole("region", { name: "Invite link" })
    expect(within(link).getByLabelText("Invite link for new@example.com")).toHaveProperty("value", LINK)
    await userEv.click(within(link).getByRole("button", { name: "Copy" }))
    expect(await navigator.clipboard.readText()).toBe(LINK)
    expect(within(link).getByRole("button", { name: "Copied" })).toBeTruthy()

    await userEv.click(within(link).getByRole("button", { name: "Close the invite link" }))
    expect(within(panel).queryByRole("region", { name: "Invite link" })).toBeNull()
  })

  it("says when the person is already in the list or already invited", async () => {
    backend({ invites: [pendingInvite] })
    openApp("/lists/trip")

    let panel = await invite("priya@example.com")
    expect((await within(panel).findByRole("alert")).textContent).toBe("priya@example.com already has access to this list.")
    panel = await invite("meera@example.com")
    await waitFor(() => expect(within(panel).getByRole("alert").textContent).toBe("meera@example.com is already invited."))
    expect((within(panel).getByLabelText("Email to invite") as HTMLInputElement).value).toBe("meera@example.com")
  })

  it("cancels an invite", async () => {
    backend({ invites: [pendingInvite] })
    openApp("/lists/trip")
    const panel = await openPeople()
    await userEvent.click(await within(panel).findByRole("button", { name: "Cancel the invite for meera@example.com" }))

    await waitFor(() => expect(within(panel).queryByText("meera@example.com")).toBeNull())
  })

  it("removes a person after asking", async () => {
    backend()
    openApp("/lists/trip")
    const panel = await openPeople()
    await userEvent.click(await within(panel).findByRole("button", { name: "Remove Priya Nair" }))
    const dialog = await screen.findByRole("alertdialog", { name: "Remove Priya Nair?" })
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }))

    await waitFor(() => expect(within(panel).queryByText("Priya Nair")).toBeNull())
    expect(screen.queryByText(/shared with/)).toBeNull()
    expect(screen.getByText("Done")).toBeTruthy() // Priya left, so her tick has no name any more
  })

  it("shows how many people share each list on home", async () => {
    backend()
    openApp("/")
    expect(await screen.findByText("You and 1")).toBeTruthy()
  })
})

describe("sharing, as a member", () => {
  it("sees the people, but cannot invite, remove or see invites", async () => {
    const { requests } = backend({ me: priya })
    openApp("/lists/trip")
    const panel = await openPeople()

    expect(within(panel).getByRole("heading", { name: "People" })).toBeTruthy()
    expect(within(panel).queryByLabelText("Email to invite")).toBeNull()
    expect(within(panel).queryByRole("button", { name: /Remove/ })).toBeNull()
    expect(screen.getByText("Done by you")).toBeTruthy()
    expect(requests.some((request) => request.route.endsWith("/lists/trip/invites"))).toBe(false)
  })

  it("leaves the list and goes home, without asking for the list again", async () => {
    const { requests } = backend({ me: priya })
    openApp("/lists/trip")
    const panel = await openPeople()
    await userEvent.click(within(panel).getByRole("button", { name: "Leave list" }))
    const dialog = await screen.findByRole("alertdialog", { name: "Leave Trip?" })
    const before = requests.length
    await userEvent.click(within(dialog).getByRole("button", { name: "Leave list" }))

    await waitFor(() => expect(window.location.pathname).toBe("/"))
    expect(await screen.findByText("No lists yet. Create your first one.")).toBeTruthy()
    expect(requests.slice(before).map((request) => request.route)).not.toContain("GET /lists/trip")
  })

  it("shows a list shared with you on home", async () => {
    backend({ me: priya })
    openApp("/")
    expect(await screen.findByText("Shared with you")).toBeTruthy()
  })
})

describe("the inbox", () => {
  const fromSam: InboxInvite = {
    id: "invite-1",
    createdAt: new Date().toISOString(),
    list: { id: "trip", title: "Trip" },
    invitedBy: { id: sam.id, name: "Sam" },
  }
  const openInbox = async () => {
    await userEvent.click(await screen.findByRole("button", { name: "Invites, 1 new" }))
    return screen.findByRole("dialog", { name: "Invites" })
  }

  it("shows the invite on the bell and in the side menu, and Accept opens the list", async () => {
    backend({ me: priya, members: [sam], inbox: [fromSam] })
    openApp("/")
    expect(await screen.findByText("No lists yet. Create your first one.")).toBeTruthy()
    expect(await screen.findByRole("button", { name: "Inbox, 1 new" })).toBeTruthy()

    const inbox = await openInbox()
    expect(within(inbox).getByText(/invited you to/).textContent).toBe("Sam invited you to Trip")
    expect(within(inbox).getByText("today")).toBeTruthy()
    await userEvent.click(within(inbox).getByRole("button", { name: "Accept the invite to Trip" }))

    expect(await screen.findByText("You joined Trip.")).toBeTruthy()
    await waitFor(() => expect(window.location.pathname).toBe("/lists/trip"))
    expect(await screen.findByRole("heading", { level: 1, name: "Trip" })).toBeTruthy()
    expect(await screen.findByRole("button", { name: "Invites" })).toBeTruthy() // no count any more
    expect(screen.queryByRole("dialog", { name: "Invites" })).toBeNull()
  })

  it("declines an invite", async () => {
    backend({ me: priya, members: [sam], inbox: [fromSam] })
    openApp("/")
    const inbox = await openInbox()
    await userEvent.click(within(inbox).getByRole("button", { name: "Decline the invite to Trip" }))

    expect(await within(inbox).findByText("No invites right now.")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Invites" })).toBeTruthy()
    expect(window.location.pathname).toBe("/")
  })

  it("says so when the invite was cancelled in the meantime, and drops it", async () => {
    const { server } = backend({ me: priya, members: [sam], inbox: [fromSam] })
    openApp("/")
    const inbox = await openInbox()
    server.inbox = [] // the owner cancelled it
    await userEvent.click(within(inbox).getByRole("button", { name: "Accept the invite to Trip" }))

    expect(await screen.findByText("This invite is no longer valid.")).toBeTruthy()
    expect(await within(inbox).findByText("No invites right now.")).toBeTruthy()
  })
})
