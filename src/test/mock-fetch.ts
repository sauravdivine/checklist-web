import { vi } from "vitest"

type Reply = { status: number; body?: unknown }
type Request = { route: string; token: string | null; body: unknown; credentials?: string }

// Replaces fetch. `reply` gets each request, for example route "POST /auth/login", and returns the answer: a status
// and a JSON body, or a ready Response (a stream, see sseReply). Returns the list of requests that were made.
export function mockFetch(reply: (request: Request) => Reply | Response | Promise<Reply | Response>) {
  const requests: Request[] = []

  live = null // each test starts without a stream
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const route = `${init.method ?? "GET"} ${new URL(url).pathname}`
    // The live updates stream is not in `requests`: it opens on its own, and tests count the other requests.
    if (route === "GET /events") return openStream(init)

    const request: Request = {
      route,
      token: new Headers(init.headers).get("Authorization"),
      body: init.body ? JSON.parse(init.body as string) : undefined,
      credentials: init.credentials,
    }
    requests.push(request)
    const answer = await reply(request)
    if (answer instanceof Response) return answer
    const { status, body } = answer
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })

  return requests
}

// A Server-Sent Events answer that sends `events` and then ends. Without `end`, it stays open after them, until
// the test calls the returned `cut()` (the connection drops) or the request is aborted.
export function sseReply(events: { event: string; data: unknown }[], { end = true } = {}) {
  let controller!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start(open) {
      controller = open
      for (const { event, data } of events) {
        open.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
      }
      if (end) open.close()
    },
  })
  const response = new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } })
  return Object.assign(response, {
    send: (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)),
    cut: () => controller.close(),
  })
}

export function errorReply(status: number, message: string | string[]): Reply {
  return { status, body: { statusCode: status, message, error: "Error" } }
}

// GET /events. A test that wants live updates calls liveStream() after mockFetch(). Without it the stream
// never opens: the request just waits, so the other tests see no resync and no extra requests.
type LiveStream = {
  opens: (string | null)[] // the Authorization header of every open, in order
  status: number // the answer to the next open: 200 streams, 401 means "expired token"
  send: (event: { type: string; [field: string]: unknown }) => void // one message on the open stream
  end: () => void // the server ends the stream (token expired, restart)
}

let live: (LiveStream & { controller: ReadableStreamDefaultController<Uint8Array> | null }) | null = null

export function liveStream(): LiveStream {
  const stream = {
    opens: [] as (string | null)[],
    status: 200,
    controller: null as ReadableStreamDefaultController<Uint8Array> | null,
    send(event: { type: string; [field: string]: unknown }) {
      if (!stream.controller) throw new Error("The stream is not open")
      stream.controller.enqueue(new TextEncoder().encode(`id: 1\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`))
    },
    end() {
      stream.controller?.close()
      stream.controller = null
    },
  }
  live = stream
  return stream
}

function openStream(init: RequestInit): Promise<Response> {
  const signal = init.signal
  if (!live) {
    return new Promise((_resolve, reject) => signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))))
  }
  const stream = live
  stream.opens.push(new Headers(init.headers).get("Authorization"))
  if (stream.status !== 200) {
    const status = stream.status
    stream.status = 200 // the next open works again
    return Promise.resolve(new Response(null, { status }))
  }
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      stream.controller = controller
      signal?.addEventListener("abort", () => {
        if (stream.controller === controller) stream.controller = null
        try {
          controller.close()
        } catch {
          // already closed
        }
      })
    },
  })
  return Promise.resolve(new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } }))
}
