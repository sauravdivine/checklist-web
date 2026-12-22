// The only place that talks to the backend. Rules: PLAN.md, "Rules for api.ts and the auth provider".

export const API_URL = import.meta.env.VITE_API_URL

type ApiOptions = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown }

// In memory only: a page reload forgets it, and /auth/refresh gets a new one.
let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

// For the live updates stream, which is not a normal request (src/lib/live-updates.ts).
// A function, not the value: every reconnect must read the token as it is now.
export function getAccessToken() {
  return accessToken
}

// The auth provider registers a callback here, so it knows when the session is over.
let onSessionExpired: (() => void) | null = null

export function setOnSessionExpired(callback: (() => void) | null) {
  onSessionExpired = callback
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const sentToken = accessToken !== null
  let response = await send(path, options)

  // Only a request that carried a token can have an expired one.
  // A 401 from /auth/login (no token) is a wrong password.
  if (response.status === 401 && sentToken) {
    await refreshSession()
    response = await send(path, options)
  }

  return parse<T>(response)
}

let refreshing: Promise<void> | null = null

// One refresh at a time. The backend treats a second use of the same cookie as theft and ends the session.
export function refreshSession(): Promise<void> {
  refreshing ??= navigator.locks.request("auth-refresh", requestNewToken).finally(() => {
    refreshing = null
  })
  return refreshing
}

async function requestNewToken() {
  const response = await send("/auth/refresh", { method: "POST" })

  if (response.status === 401) {
    accessToken = null
    onSessionExpired?.()
  }

  const data = await parse<{ accessToken: string }>(response)
  accessToken = data.accessToken
}

function send(path: string, { method = "GET", body }: ApiOptions) {
  const headers = new Headers()
  if (body !== undefined) headers.set("Content-Type", "application/json")
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`)

  return fetch(API_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
  })
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) throw new ApiError(response.status, await readErrorMessage(response))
  if (response.status === 204) return undefined as T
  return response.json()
}

// Nest sends { statusCode, message, error }, where message is a string or a string[].
async function readErrorMessage(response: Response) {
  try {
    const { message } = (await response.json()) as { message: string | string[] }
    return Array.isArray(message) ? message.join(". ") : message
  } catch {
    return "Something went wrong. Please try again."
  }
}
