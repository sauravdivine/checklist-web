import { vi } from "vitest"

type Reply = { status: number; body?: unknown }
type Request = { route: string; token: string | null; body: unknown; credentials?: string }

// Replaces fetch. `reply` gets each request, for example route "POST /auth/login", and returns the answer.
// Returns the list of requests that were made.
export function mockFetch(reply: (request: Request) => Reply | Promise<Reply>) {
  const requests: Request[] = []

  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const request: Request = {
      route: `${init.method} ${new URL(url).pathname}`,
      token: new Headers(init.headers).get("Authorization"),
      body: init.body ? JSON.parse(init.body as string) : undefined,
      credentials: init.credentials,
    }
    requests.push(request)
    const { status, body } = await reply(request)
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })

  return requests
}

export function errorReply(status: number, message: string | string[]): Reply {
  return { status, body: { statusCode: status, message, error: "Error" } }
}
