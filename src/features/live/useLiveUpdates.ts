import { useEffect, useEffectEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { matchPath, useNavigate } from "react-router"
import { toast } from "sonner"

import { useAuth } from "@/features/auth/auth-context"
import { applyEvent } from "@/features/live/apply-event"
import type { LiveEvent } from "@/features/live/types"
import { runLiveUpdates } from "@/lib/live-updates"

// Keeps this tab in sync with the server while someone is signed in. Used once, in AppLayout:
// it mounts after sign in and unmounts on logout, and the unmount closes the stream.
export function useLiveUpdates() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const navigate = useNavigate()

  // An effect event reads the latest user without being a dependency of the effect below,
  // so moving between pages does not close and reopen the stream.
  const onEvent = useEffectEvent((data: unknown) => {
    const notice = applyEvent(queryClient, data as LiveEvent, user?.id)
    if (!notice) return

    if (notice.kind === "ticked") {
      toast(`${notice.by} ticked “${notice.item}”`, { description: notice.list })
      return
    }

    // A list I can no longer open. Only the open list needs a message and a way out.
    // window.location, not the router's location: after my own delete the dialog has already called
    // navigate("/"), but React has not rendered it yet, so the router's location still says the list.
    const openListId = matchPath("/lists/:listId", window.location.pathname)?.params.listId
    if (openListId !== notice.listId) return
    // My own delete or leave in this tab: its dialog already goes home, and the message would be wrong.
    const mine = queryClient.isMutating({ mutationKey: [notice.reason === "deleted" ? "delete-list" : "leave-list", notice.listId] })
    if (mine > 0) return
    toast.info(notice.reason === "deleted" ? "This list was deleted." : "You no longer have access to this list.")
    void navigate("/", { replace: true }) // Back must not return to a list that is gone
  })

  useEffect(() => {
    const controller = new AbortController()
    void runLiveUpdates(controller.signal, {
      // Resync every time the stream opens: events sent while it was closed are lost (the server keeps no history).
      // It refetches only the queries on screen; the rest are marked stale.
      // While a tick is on its way, leave ["lists"] alone: a refetch could bring the state from before the tick
      // and undo it on screen (why the tick calls cancelQueries). The tick refetches ["lists"] when it is done.
      onOpen: () => {
        const ticking = queryClient.isMutating({ mutationKey: ["toggle-item"] }) > 0
        void queryClient.invalidateQueries(ticking ? { predicate: (query) => query.queryKey[0] !== "lists" } : undefined)
      },
      onEvent: (data) => onEvent(data),
    })
    return () => controller.abort() // logout, or StrictMode's test unmount in dev
  }, [queryClient])
}
