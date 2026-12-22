import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api"

export type InvitePreview = { listTitle: string; invitedBy: string; sentTo: string; emailMatches: boolean }

// The token always goes in the BODY, never in a URL (it would end up in server logs).

// POST /invites/link/preview { token }. A POST, but it only reads: a useQuery, not a useMutation.
// Query key: ["invite-link", token]. With the token in it, a second link opened later never shows the first one's preview.
// 404: the link is unknown, used, cancelled or expired. Retrying will not change that (QueryProvider skips 4xx).
export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: ["invite-link", token],
    queryFn: () => api<InvitePreview>("/invites/link/preview", { method: "POST", body: { token } }),
  })
}

// POST /invites/link/accept { token } → { listId }. Afterwards my lists are out of date: the new one must show on home.
export function useAcceptInviteLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) =>
      api<{ listId: string }>("/invites/link/accept", { method: "POST", body: { token } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// POST /invites/link/decline { token } → 204. Nothing in the cache changes: I never joined, and a link
// invite is not in my inbox. So no onSuccess at all.
export function useDeclineInviteLink() {
  return useMutation({
    mutationFn: (token: string) => api<void>("/invites/link/decline", { method: "POST", body: { token } }),
  })
}
