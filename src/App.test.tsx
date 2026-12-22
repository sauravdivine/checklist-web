import { StrictMode } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import App from "@/App"
import { api, setAccessToken } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// The whole auth flow through the real App: provider, routes and forms. Only fetch is fake.

const user = { id: "1", email: "sam@example.com", name: "Sam" }
const PASSWORD = "correct-password"

// A small backend. `session` is the refresh cookie: true means the user has one.
function backend({ session }: { session: boolean }) {
  const server = { session, down: false, broken: false }
  const requests = mockFetch(({ route, token, body }) => {
    if (server.down) throw new TypeError("Failed to fetch")
    switch (route) {
      case "POST /auth/refresh":
        if (server.broken) return errorReply(500, "Internal server error")
        return server.session ? { status: 200, body: { accessToken: "good" } } : errorReply(401, "Invalid refresh token")
      case "POST /auth/login":
        if ((body as { password: string }).password !== PASSWORD) return errorReply(401, "Invalid email or password")
        server.session = true
        return { status: 200, body: { user, accessToken: "good" } }
      case "POST /auth/register":
        if ((body as { email: string }).email === "taken@example.com") return errorReply(409, "Already exists")
        server.session = true
        return { status: 201, body: { user, accessToken: "good" } }
      case "POST /auth/logout":
        server.session = false
        return { status: 204 }
      case "GET /auth/me":
        return token === "Bearer good" ? { status: 200, body: user } : errorReply(401, "Missing access token")
      case "GET /invites":
      case "GET /lists":
        if (server.session) return { status: 200, body: [] }
        return errorReply(401, "Invalid or expired access token")
      default:
        return errorReply(401, "Invalid or expired access token")
    }
  })
  return { server, requests }
}

function openApp(path: string) {
  window.history.replaceState(null, "", path)
  // StrictMode, like main.tsx: it runs the start-up effect twice.
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

async function signIn(password: string) {
  await userEvent.type(await screen.findByLabelText("Email"), user.email)
  await userEvent.type(screen.getByLabelText("Password"), password)
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
}

async function logOut() {
  await userEvent.click(await screen.findByRole("button", { name: "Account menu" }))
  await userEvent.click(await screen.findByRole("menuitem", { name: "Log out" }))
  await screen.findByRole("alertdialog")
  await userEvent.click(screen.getByRole("button", { name: "Log out" }))
}

beforeEach(() => setAccessToken(null))

describe("app start", () => {
  it("restores the session with one refresh", async () => {
    const { requests } = backend({ session: true })
    openApp("/")

    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
    expect(requests.filter((request) => request.route === "POST /auth/refresh")).toHaveLength(1)
  })

  it("never shows the sign in form while it is still checking", async () => {
    backend({ session: true })
    openApp("/sign-in")

    expect(screen.queryByText("Welcome back")).toBeNull()
    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
  })

  it("sends a signed-out user from home to sign in", async () => {
    backend({ session: false })
    openApp("/")

    expect(await screen.findByText("Welcome back")).toBeTruthy()
    expect(window.location.pathname).toBe("/sign-in")
    expect(screen.queryByText("You have been signed out.")).toBeNull()
  })

  it("says the server cannot be reached, and Try again recovers", async () => {
    const { server } = backend({ session: true })
    server.down = true
    openApp("/")

    expect(await screen.findByRole("heading", { name: "Could not reach the server" })).toBeTruthy()
    expect(screen.queryByText("Welcome back")).toBeNull()

    server.down = false
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
  })

  it("treats a server error as unreachable, not as signed out", async () => {
    backend({ session: true }).server.broken = true
    openApp("/")

    expect(await screen.findByRole("heading", { name: "Could not reach the server" })).toBeTruthy()
  })
})

describe("going back to the page asked for", () => {
  it("after sign in, opens the page the user first asked for", async () => {
    backend({ session: false })
    openApp("/?q=milk")
    await screen.findByText("Welcome back")
    await signIn(PASSWORD)

    expect(await screen.findByText("Search results")).toBeTruthy()
    expect(window.location.pathname + window.location.search).toBe("/?q=milk")
  })

  it("after a logout, the next sign in starts at home", async () => {
    backend({ session: true })
    openApp("/?q=milk")
    await logOut()
    await screen.findByText("You have been signed out.")
    await signIn(PASSWORD)

    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
    expect(window.location.search).toBe("")
  })

  it("after the session expires, signing in again returns to the same page", async () => {
    const { server } = backend({ session: true })
    openApp("/?q=milk")
    await screen.findByText("Search results")
    server.session = false
    await api("/lists").catch(() => {})
    await screen.findByText("Welcome back")
    await signIn(PASSWORD)

    expect(await screen.findByText("Search results")).toBeTruthy()
    expect(window.location.search).toBe("?q=milk")
  })
})

describe("sign in", () => {
  it("goes home with the right password", async () => {
    backend({ session: false })
    openApp("/sign-in")
    await signIn(PASSWORD)

    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
    expect(window.location.pathname).toBe("/")
  })

  it("shows an error for a wrong password, and lets the user try again", async () => {
    backend({ session: false })
    openApp("/sign-in")
    await signIn("wrong-password")

    expect((await screen.findByRole("alert")).textContent).toBe("Email or password is wrong.")
    expect(screen.getByRole("button", { name: "Sign in" })).toHaveProperty("disabled", false)
  })

  it("says so when the server cannot be reached", async () => {
    const { server } = backend({ session: false })
    openApp("/sign-in")
    await screen.findByText("Welcome back")
    server.down = true
    await signIn(PASSWORD)

    expect((await screen.findByRole("alert")).textContent).toBe("Could not reach the server. Please try again.")
  })
})

describe("register", () => {
  async function register(email: string) {
    await userEvent.type(await screen.findByLabelText("Name"), user.name)
    await userEvent.type(screen.getByLabelText("Email"), email)
    await userEvent.type(screen.getByLabelText("Password"), PASSWORD)
    await userEvent.click(screen.getByRole("button", { name: "Create account" }))
  }

  it("creates the account and goes home", async () => {
    const { requests } = backend({ session: false })
    openApp("/register")
    await register(user.email)

    expect(await screen.findByText("Hello Sam!")).toBeTruthy()
    expect(requests.find((request) => request.route === "POST /auth/register")?.body).toEqual({ name: "Sam", email: user.email, password: PASSWORD })
  })

  it("says when the email is taken", async () => {
    backend({ session: false })
    openApp("/register")
    await register("taken@example.com")

    expect((await screen.findByRole("alert")).textContent).toBe("An account with this email already exists.")
  })
})

describe("end of a session", () => {
  it("logs out, and says so on sign in", async () => {
    backend({ session: true })
    openApp("/")
    await logOut()

    expect(await screen.findByText("You have been signed out.")).toBeTruthy()
    expect(window.location.pathname).toBe("/sign-in")
  })

  it("stays signed in when log out fails", async () => {
    const { server } = backend({ session: true })
    openApp("/")
    await screen.findByText("Hello Sam!")
    server.down = true
    await logOut()

    expect(await screen.findByText("Could not log out. Please try again.")).toBeTruthy()
    expect(screen.getByText("Hello Sam!")).toBeTruthy()
  })

  it("goes to sign in when the session expires", async () => {
    const { server } = backend({ session: true })
    openApp("/")
    await screen.findByText("Hello Sam!")
    server.session = false
    await api("/lists").catch(() => {})

    expect(await screen.findByText("Welcome back")).toBeTruthy()
  })
})

describe("Google sign-in", () => {
  it("back from Google with a session: goes home after one refresh", async () => {
    const { requests } = backend({ session: true })
    openApp("/auth/callback")
    expect(await screen.findByRole("heading", { name: /Hello Sam/ })).toBeTruthy()
    expect(window.location.pathname).toBe("/")
    // StrictMode starts the app twice, and still only one refresh: a second would end the session.
    expect(requests.filter((request) => request.route === "POST /auth/refresh")).toHaveLength(1)
  })

  it("back from Google without a session: sign in with a message", async () => {
    backend({ session: false })
    openApp("/auth/callback")
    expect(await screen.findByText("Google sign-in failed. Please try again.")).toBeTruthy()
    expect(window.location.pathname).toBe("/sign-in")
  })

  it("the button leaves the app for the backend's Google route", async () => {
    backend({ session: false })
    openApp("/sign-in")
    const link = await screen.findByRole("link", { name: "Continue with Google" })
    expect(link.getAttribute("href")).toBe("http://api.test/auth/google")
  })

  it("is on the register page too", async () => {
    backend({ session: false })
    openApp("/register")
    expect(await screen.findByRole("link", { name: "Continue with Google" })).toBeTruthy()
  })

  it("a failed Google sign-in lands on sign in with a message", async () => {
    backend({ session: false })
    openApp("/login?error=google")
    expect(await screen.findByText("Google sign-in failed. Please try again.")).toBeTruthy()
    expect(window.location.pathname).toBe("/sign-in")
  })

  it("the message goes away when the password sign-in fails for its own reason", async () => {
    backend({ session: false })
    openApp("/sign-in?error=google")
    await signIn("wrong-password")
    expect(await screen.findByText("Email or password is wrong.")).toBeTruthy()
    expect(screen.queryByText("Google sign-in failed. Please try again.")).toBeNull()
  })
})
