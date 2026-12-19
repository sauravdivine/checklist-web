import { beforeEach, describe, expect, it, vi } from "vitest"

import { api, refreshSession, setAccessToken, setOnSessionExpired } from "@/lib/api"
import { errorReply, mockFetch } from "@/test/mock-fetch"

// A backend where only the token "new" works, and refresh returns it.
function backendWithExpiredToken() {
  return mockFetch(({ route, token }) => {
    if (route === "POST /auth/refresh") return { status: 200, body: { accessToken: "new" } }
    if (token !== "Bearer new") return errorReply(401, "Invalid or expired access token")
    return { status: 200, body: [] }
  })
}

const refreshes = (requests: { route: string }[]) =>
  requests.filter((request) => request.route === "POST /auth/refresh").length

beforeEach(() => {
  setAccessToken(null)
  setOnSessionExpired(null)
})

describe("api", () => {
  it("sends JSON, the token and the cookie", async () => {
    const requests = mockFetch(() => ({ status: 201, body: { id: "1" } }))
    setAccessToken("abc")

    expect(await api("/lists", { method: "POST", body: { title: "Goa" } })).toEqual({ id: "1" })
    expect(requests).toEqual([
      { route: "POST /lists", token: "Bearer abc", body: { title: "Goa" }, credentials: "include" },
    ])
  })

  it("returns undefined for a 204", async () => {
    mockFetch(() => ({ status: 204 }))
    expect(await api("/auth/logout", { method: "POST" })).toBeUndefined()
  })

  it("throws an ApiError with the status, and joins a list of messages", async () => {
    mockFetch(() => errorReply(400, ["title is empty", "title is too short"]))
    await expect(api("/lists")).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      message: "title is empty. title is too short",
    })
  })
})

describe("expired access token", () => {
  it("refreshes, then retries with the new token", async () => {
    const requests = backendWithExpiredToken()
    setAccessToken("old")

    expect(await api("/lists")).toEqual([])
    expect(requests.map((request) => request.route)).toEqual(["GET /lists", "POST /auth/refresh", "GET /lists"])
    expect(requests[2].token).toBe("Bearer new")
  })

  it("refreshes once when several requests fail together", async () => {
    const requests = backendWithExpiredToken()
    setAccessToken("old")

    await Promise.all([api("/lists"), api("/lists"), api("/lists")])
    expect(refreshes(requests)).toBe(1)
  })

  it("can refresh again the next time the token expires", async () => {
    const requests = backendWithExpiredToken()
    await refreshSession()
    await refreshSession()
    expect(refreshes(requests)).toBe(2)
  })

  it("retries only once", async () => {
    const requests = mockFetch(({ route }) =>
      route === "POST /auth/refresh" ? { status: 200, body: { accessToken: "new" } } : errorReply(401, "No"),
    )
    setAccessToken("old")

    await expect(api("/lists")).rejects.toMatchObject({ status: 401 })
    expect(requests).toHaveLength(3)
  })

  it("does not refresh after a wrong password", async () => {
    const requests = mockFetch(() => errorReply(401, "Invalid email or password"))

    await expect(api("/auth/login", { method: "POST", body: {} })).rejects.toMatchObject({ status: 401 })
    expect(refreshes(requests)).toBe(0)
  })
})

describe("refresh fails", () => {
  it("ends the session on a 401", async () => {
    const requests = mockFetch(() => errorReply(401, "Invalid refresh token"))
    const onSessionExpired = vi.fn()
    setOnSessionExpired(onSessionExpired)
    setAccessToken("old")

    await expect(api("/lists")).rejects.toMatchObject({ status: 401 })
    expect(onSessionExpired).toHaveBeenCalledOnce()

    await api("/lists").catch(() => {})
    expect(requests.at(-1)?.token).toBeNull()
  })

  it("keeps the session when the server has a problem", async () => {
    mockFetch(() => errorReply(500, "Internal server error"))
    const onSessionExpired = vi.fn()
    setOnSessionExpired(onSessionExpired)

    await expect(refreshSession()).rejects.toMatchObject({ status: 500 })
    expect(onSessionExpired).not.toHaveBeenCalled()
  })
})
