import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { ListSummary } from "@/features/lists/types"
import type { CreatedInvite, Invite } from "@/features/share/types"
import { api } from "@/lib/api"

// The members come with the list itself (GET /lists/:listId, key ["lists", listId]), so there is no members query.
// The invites key starts with ["lists", listId], so it belongs to that list: invalidating ["lists"] refreshes it too.

// GET /lists/:listId/invites. Query key: ["lists", listId, "invites"]
// Only the owner may ask (everyone else gets a 404), so for a member the query does not run at all.
export function useInvites(listId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["lists", listId, "invites"],
    queryFn: () => api<Invite[]>(`/lists/${listId}/invites`),
    enabled,
  })
}

// POST /lists/:listId/invites { email }. Returns a CreatedInvite: `link` is set when the email has no account.
// Only the pending invites change: nobody is a member before they accept.
export function useCreateInvite(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (email: string) => api<CreatedInvite>(`/lists/${listId}/invites`, { method: "POST", body: { email } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists", listId, "invites"] }),
  })
}

// DELETE /lists/:listId/invites/:inviteId. Same as above.
export function useCancelInvite(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: string) => api<void>(`/lists/${listId}/invites/${inviteId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists", listId, "invites"] }),
  })
}

// DELETE /lists/:listId/members/:userId, by the owner. The prefix ["lists"] covers both: `members` in
// ["lists", listId] and `memberCount` in ["lists"].
export function useRemoveMember(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => api<void>(`/lists/${listId}/members/${userId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// DELETE /lists/:listId/members/:myId: leaving. The page goes home afterwards, like useDeleteList:
// 1. Take the list out of the cached overview, so home does not show it for a moment.
// 2. Refresh only the overview. `exact` leaves out ["lists", listId]: we are no longer a member, so it would be a 404.
export function useLeaveList(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ["leave-list", listId], // so a live "member.removed" for my own leave does not say "no access"
    mutationFn: (myId: string) => api<void>(`/lists/${listId}/members/${myId}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.setQueryData<ListSummary[]>(["lists"], (old) => old?.filter((list) => list.id !== listId))
      void queryClient.invalidateQueries({ queryKey: ["lists"], exact: true }) // not awaited: the page can leave now
    },
  })
}
