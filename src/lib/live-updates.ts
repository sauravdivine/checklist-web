import { fetchEventSource } from "@microsoft/fetch-event-source"

import { API_URL, getAccessToken, refreshSession } from "@/lib/api"

type Handlers = {
  onOpen: () => void // the stream is open: refetch what is on screen, events sent while it was closed are lost
  onEvent: (data: unknown) => void // one event, already parsed from JSON
}

// GET /events: one stream per tab, for everything I am part of. Rules: ../checklist-api/docs/frontend-handoff.md.
// Runs until `signal` is aborted (logout). Never throws.
//
// Our own loop instead of the library's retry: the library sends the SAME headers on every retry, so after the
// access token expires (the server ends the stream then, at most 15 minutes) it would get 401 forever.
// Each turn of this loop reads the token as it is now.
export async function runLiveUpdates(signal: AbortSignal, { onOpen, onEvent }: Handlers) {
  while (!signal.aborted) {
    try {
      await fetchEventSource(`${API_URL}/events`, {
        signal,
        headers: { Authorization: `Bearer ${getAccessToken()}` },
        openWhenHidden: true, // keep it open in a background tab: fewer reconnects, and the tab is up to date
        fetch: (input, init) => fetch(input, init), // the global fetch at call time (tests replace it)
        async onopen(response) {
          if (response.status === 401) {
            await refreshSession() // the shared refresh: never a second one at the same time
            throw new Error("Token refreshed, open again")
          }
          if (!response.ok) throw new Error(`Live updates: ${response.status}`)
          onOpen()
        },
        onmessage(message) {
          if (message.event) onEvent(JSON.parse(message.data)) // lines starting with ":" are heartbeats
        },
        onclose() {
          throw new Error("Stream ended") // token expired or server restarted: open again
        },
        onerror(error) {
          throw error // no library retry: our loop decides
        },
      })
    } catch {
      if (signal.aborted) return
      // 1 to 3 s, random, so after a server restart not every tab comes back in the same moment
      await wait(1000 + Math.random() * 2000, signal)
    }
  }
}

// setTimeout as a promise, cut short by the signal (a logout should not wait for it).
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const stop = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop) // the loop runs for hours: do not pile up listeners
      resolve()
    }, ms)
    signal.addEventListener("abort", stop, { once: true })
  })
}
