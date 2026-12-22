import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { InboxInvite } from "@/features/share/types"
import { api } from "@/lib/api"

// Invites sent to me. Not under ["lists"]: they are not about a list I can open yet,
// and a refresh of my lists (after every tick) does not need to fetch them again.

// GET /invites. Query key: ["invites"]
// The bell and the Inbox item both use it. Same key = same cache entry, so one request serves both.
// Kept up to date by the live updates stream (invite.received, invite.removed), and refetched when it reopens.
export function useInbox() {
  return useQuery({
    queryKey: ["invites"],
    queryFn: () => api<InboxInvite[]>("/invites"),
  })
}

// POST /invites/:inviteId/accept → { listId }. Afterwards the inbox AND my lists are out of date:
// the invite is used, and the new list must show on home.
// onSettled, not onSuccess: a 404 (the owner cancelled it) must also drop the row from the inbox.
export function useAcceptInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: string) => api<{ listId: string }>(`/invites/${inviteId}/accept`, { method: "POST" }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["invites"] })
      void queryClient.invalidateQueries({ queryKey: ["lists"] })
    },
  })
}

// POST /invites/:inviteId/decline → 204. Afterwards only the inbox. onSettled for the same reason.
export function useDeclineInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: string) => api<void>(`/invites/${inviteId}/decline`, { method: "POST" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["invites"] }),
  })
}
