import { StrictMode } from "react"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import App from "@/App"
import { setAccessToken } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// The invite link page (/invite/<token>) through the real App. Only fetch is fake.

const priya = { id: "2", email: "priya@example.com", name: "Priya" }
const PASSWORD = "correct-password"
const TOKEN = "secret-token"
const dates = { createdAt: "2026-12-22T00:00:00Z", updatedAt: "2026-12-22T00:00:00Z" }
const trip = { id: "trip", title: "Trip", ownerId: "1", ...dates }

// `session`: Priya has a refresh cookie. `forOther`: the link was sent to another email. `dead`: used or expired.
function backend({ session = true, forOther = false, dead = false } = {}) {
  const server = { session, joined: false, dead }
  const requests = mockFetch(({ route, body }) => {
    const token = (body as { token?: string } | undefined)?.token
    switch (route) {
      case "POST /auth/refresh":
        return server.session ? { status: 200, body: { accessToken: "good" } } : errorReply(401, "Invalid refresh token")
      case "POST /auth/login":
      case "POST /auth/register":
        server.session = true
        return { status: 200, body: { user: priya, accessToken: "good" } }
      case "POST /auth/logout":
        server.session = false
        return { status: 204 }
      case "GET /auth/me":
        return { status: 200, body: priya }
      case "GET /invites":
        return { status: 200, body: [] }
      case "GET /lists": {
        const summary = { ...trip, itemCount: 0, doneCount: 0, memberCount: 2 }
        return { status: 200, body: server.joined ? [summary] : [] }
      }
      case "GET /lists/trip":
        return { status: 200, body: { ...trip, items: [], members: [] } }
      case "POST /invites/link/preview":
        if (server.dead || token !== TOKEN) return errorReply(404, "Invite not found")
        return {
          status: 200,
          body: { listTitle: "Trip", invitedBy: "Sam", sentTo: "p•••@example.com", emailMatches: !forOther },
        }
      case "POST /invites/link/accept":
      case "POST /invites/link/decline":
        if (server.dead || token !== TOKEN || forOther) return errorReply(404, "Invite not found")
        server.dead = true // single use
        server.joined = route.endsWith("accept")
        return route.endsWith("accept") ? { status: 200, body: { listId: "trip" } } : { status: 204 }
      default:
        return errorReply(404, "Not found")
    }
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

async function signIn() {
  await userEvent.type(await screen.findByLabelText("Email"), priya.email)
  await userEvent.type(screen.getByLabelText("Password"), PASSWORD)
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
}

const joinHeading = () => screen.findByRole("heading", { name: "Join Trip" })

beforeEach(() => {
  setAccessToken(null)
  sessionStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
})

describe("the invite link, signed in", () => {
  it("takes the token out of the address, shows the invite, and Accept opens the list", async () => {
    const { requests } = backend()
    openApp(`/invite/${TOKEN}`)

    expect(await joinHeading()).toBeTruthy()
    expect(window.location.pathname).toBe("/invite")
    expect(screen.getByText("Sam invited you to this shared list. You can tick items and add new ones.")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Accept invite" }))

    expect(await screen.findByText("You joined Trip.")).toBeTruthy()
    await waitFor(() => expect(window.location.pathname).toBe("/lists/trip"))
    expect(sessionStorage.length).toBe(0)
    // The token travels in the body only, never in a URL.
    expect(requests.some((request) => request.route.includes(TOKEN))).toBe(false)
    expect(requests.find((request) => request.route === "POST /invites/link/accept")?.body).toEqual({ token: TOKEN })
  })

  it("declines, and goes home", async () => {
    backend()
    openApp(`/invite/${TOKEN}`)
    await joinHeading()
    await userEvent.click(screen.getByRole("button", { name: "Decline" }))

    expect(await screen.findByText("Invite declined.")).toBeTruthy()
    await waitFor(() => expect(window.location.pathname).toBe("/"))
    expect(sessionStorage.length).toBe(0)
  })

  it("says when the link was sent to another email, without Accept", async () => {
    backend({ forOther: true })
    openApp(`/invite/${TOKEN}`)

    expect(await screen.findByRole("heading", { name: "This invite is for another email" })).toBeTruthy()
    expect(screen.getByText(/Sam invited p•••@example\.com to/).textContent).toContain("Sign in with that email")
    expect(screen.queryByRole("button", { name: "Accept invite" })).toBeNull()
  })

  it("says when the link does not work any more, and forgets it", async () => {
    backend({ dead: true })
    openApp(`/invite/${TOKEN}`)

    expect(await screen.findByRole("heading", { name: "This invite link does not work" })).toBeTruthy()
    await waitFor(() => expect(sessionStorage.length).toBe(0))
  })

  it("/invite without a saved link says it does not work", async () => {
    backend()
    openApp("/invite")
    expect(await screen.findByRole("heading", { name: "This invite link does not work" })).toBeTruthy()
  })
})

describe("the invite link, signed out", () => {
  it("signs in first, then shows the invite", async () => {
    backend({ session: false })
    openApp(`/invite/${TOKEN}`)

    expect(await screen.findByText("Sign in with the email the invite was sent to. The invite opens next.")).toBeTruthy()
    expect(window.location.pathname).toBe("/sign-in")
    await signIn()
    expect(await joinHeading()).toBeTruthy()
  })

  it("can create an account first, then shows the invite", async () => {
    backend({ session: false })
    openApp(`/invite/${TOKEN}`)
    await userEvent.click(await screen.findByRole("link", { name: "Create an account" }))

    expect(await screen.findByText("Use the email the invite was sent to. The invite opens next.")).toBeTruthy()
    await userEvent.type(screen.getByLabelText("Name"), priya.name)
    await userEvent.type(screen.getByLabelText("Email"), priya.email)
    await userEvent.type(screen.getByLabelText("Password"), PASSWORD)
    await userEvent.click(screen.getByRole("button", { name: "Create account" }))
    expect(await joinHeading()).toBeTruthy()
  })

  it("comes back to the invite after Google sign-in", async () => {
    backend({ session: false })
    openApp(`/invite/${TOKEN}`)
    await screen.findByText(/The invite opens next/)
    // The browser goes to Google and back: a fresh page load at /auth/callback, with the cookie set.
    cleanup()
    setAccessToken(null)
    backend({ session: true })
    openApp("/auth/callback")

    expect(await joinHeading()).toBeTruthy()
  })

  it("with the wrong account, Sign out and sign in again comes back to the invite", async () => {
    const { server } = backend({ forOther: true })
    openApp(`/invite/${TOKEN}`)
    await userEvent.click(await screen.findByRole("button", { name: "Sign out and switch account" }))
    expect(await screen.findByText(/The invite opens next/)).toBeTruthy()

    await signIn()
    expect(await screen.findByRole("heading", { name: "This invite is for another email" })).toBeTruthy()
    expect(server.session).toBe(true)
  })
})
