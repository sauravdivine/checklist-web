import { fetchEventSource } from "@microsoft/fetch-event-source"

import { API_URL, ApiError, getAccessToken, refreshSession } from "@/lib/api"
import type { ChatReply } from "@/features/assistant/types"

// What the chat does with each event while the reply is being written.
export type StreamHandlers = {
  onToolStart: (name: string) => void
  onToolDone: (name: string, ok: boolean) => void
  onText: (text: string) => void
}

// The server sent `error`: the model failed mid-turn. Like a 500 on the JSON route, tools may already have run.
export class AssistantFailed extends Error {}

// The stream ended with no `done` and no `error`. The server finishes the turn anyway, so sending again would run
// the tools twice. The chat says to check the lists instead, with no Try again.
export class ConnectionLost extends Error {}

class Expired401 extends Error {} // a 401 before the stream started: nothing ran

// 429: more than 20 chat messages in a minute (backend 7d). Comes before the stream starts, so nothing ran and the
// message was not taken. `retryAt` is when sending works again, from the Retry-After header (in seconds).
export class RateLimited extends ApiError {
  readonly retryAt: number

  constructor(message: string, seconds: number) {
    super(429, message)
    this.retryAt = Date.now() + seconds * 1000
  }
}

// POST /assistant/chat/stream (checklist-api docs/frontend-handoff.md, "Assistant chat, streamed").
// Resolves with the `done` body, the same as the JSON route's reply.
//
// The rule that shapes all of this: a POST that is sent again runs the tools again (two lists, two shares). So
// the library may never retry or reopen by itself, and the only resend is after a 401 before the stream started.
export async function streamChat(body: object, handlers: StreamHandlers, signal: AbortSignal): Promise<ChatReply> {
  try {
    return await openStream(body, handlers, signal)
  } catch (error) {
    if (!(error instanceof Expired401)) throw error
    await refreshSession() // the shared refresh, never a second one at the same time
    return openStream(body, handlers, signal, true) // once only: a second 401 is thrown as an ApiError
  }
}

async function openStream(body: object, handlers: StreamHandlers, signal: AbortSignal, retried = false) {
  let reply: ChatReply | null = null
  let failed: string | null = null

  await fetchEventSource(`${API_URL}/assistant/chat/stream`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getAccessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
    // The library closes the request when the tab is hidden and sends it AGAIN when the tab is visible. Off.
    openWhenHidden: true,
    fetch: (input, init) => fetch(input, init), // the global fetch at call time (tests replace it)
    async onopen(response) {
      if (response.ok && response.headers.get("content-type")?.startsWith("text/event-stream")) return
      // 400, 401, 429 come as normal JSON, before anything ran.
      if (response.status === 401 && !retried && getAccessToken() !== null) throw new Expired401()
      if (response.status === 429) throw new RateLimited(await errorMessage(response), retryAfter(response))
      throw new ApiError(response.status, await errorMessage(response))
    },
    onmessage({ event, data }) {
      if (!event) return
      const fields = JSON.parse(data)
      if (event === "tool_start") handlers.onToolStart(fields.name)
      else if (event === "tool_done") handlers.onToolDone(fields.name, fields.ok)
      else if (event === "text") handlers.onText(fields.text)
      else if (event === "done") reply = fields
      else if (event === "error") failed = fields.message
    },
    onclose() {
      // `done` and `error` are always the last event. Ending without one means the connection dropped.
      if (!reply && failed === null) throw new ConnectionLost("Connection lost")
    },
    onerror(error) {
      throw error // stop the library from retrying: a retry would send the message again
    },
  })

  if (failed !== null) throw new AssistantFailed(failed)
  // The library resolves without an error when `signal` aborts (New chat, log out). Nobody reads this any more.
  if (!reply) throw new DOMException("Aborted", "AbortError")
  return reply as ChatReply
}

// Retry-After is a number of seconds here. A missing or odd value waits the full minute of the limit.
function retryAfter(response: Response) {
  const seconds = Number(response.headers.get("retry-after"))
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60
}

// Nest sends { statusCode, message, error }, where message is a string or a string[].
async function errorMessage(response: Response) {
  try {
    const { message } = (await response.json()) as { message: string | string[] }
    return Array.isArray(message) ? message.join(". ") : message
  } catch {
    return response.statusText || "Request failed"
  }
}
