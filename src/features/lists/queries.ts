import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api"

import type { Item, List, ListDetail, ListSummary } from "@/features/lists/types"


// GET /lists. Query key: ["lists"]
export function useLists() {
  return useQuery({
    queryKey: ["lists"],
    queryFn: () => api<ListSummary[]>("/lists"),
  })
}

// GET /lists/:listId. Query key: ["lists", listId]
export const useList = (listId: string) => {
  return useQuery({
    queryKey: ["lists", listId],
    queryFn: () => api<ListDetail>(`/lists/${listId}`)
  })
}

// POST /lists { title }. Afterwards ["lists"] is out of date.
export function useCreateList() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (title: string) => api<List>("/lists", { method: "POST", body: { title } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// POST /lists/:listId/items { title }. Afterwards the open list AND the counts on the cards are out of date.
export const useAddItem = (listId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => api<Item>(`/lists/${listId}/items`, { method: "POST", body: { title } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] })
  })
}

// PATCH /lists/:listId/items/:itemId { done }. Optimistic:
// 1. onMutate: stop running refreshes, then show the tick
// 2. onError: undo that one item, so other ticks in progress stay
// 3. onSettled: refresh from the server, but only after the last tick
export const useToggleItem = (listId: string) => {
  const queryClient = useQueryClient();
  const listKey = ["lists", listId]
  return useMutation({
    mutationKey: ["toggle-item", listId],
    mutationFn: ({ itemId, done }: { itemId: string; done: boolean }) => api<Item>(`/lists/${listId}/items/${itemId}`, { method: "PATCH", body: { done } }),
    onMutate: async ({ itemId, done }) => {
      await queryClient.cancelQueries({ queryKey: listKey })
      queryClient.setQueryData<ListDetail>(listKey, (old) =>
        old && {
          ...old,
          items: old.items.map((item) => (item.id === itemId ? { ...item, done } : item)),
        },
      )
    },
    onError: (_error, input) =>
      queryClient.setQueryData<ListDetail>(listKey, (old) =>
        old && {
          ...old,
          items: old.items.map((item) => (item.id === input.itemId ? { ...item, done: !input.done } : item)),
        },
      ),
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: ["toggle-item", listId] }) === 1) {
        return queryClient.invalidateQueries({ queryKey: ["lists"] })
      }
    }
  })
}

// PATCH /lists/:listId { title }. Afterwards the open list and its row on home are out of date.
export const useRenameList = (listId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) => api<List>(`/lists/${listId}`, { method: "PATCH", body: { title } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// PATCH /lists/:listId/items/:itemId { title }
export const useRenameItem = (listId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, title }: { itemId: string; title: string }) =>
      api<Item>(`/lists/${listId}/items/${itemId}`, { method: "PATCH", body: { title } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// DELETE /lists/:listId/items/:itemId. The counts on home change too.
export const useDeleteItem = (listId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => api<void>(`/lists/${listId}/items/${itemId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] }),
  })
}

// DELETE /lists/:listId. The page goes to home afterwards.
// 1. Take the list out of the cached overview, so home does not show it for a moment.
// 2. Refresh only the overview. `exact` leaves out ["lists", listId]: fetching a deleted list gives a 404.
export const useDeleteList = (listId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ["delete-list", listId], // so a live "list.deleted" for my own delete does not say "was deleted"
    mutationFn: () => api<void>(`/lists/${listId}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.setQueryData<ListSummary[]>(["lists"], (old) => old?.filter((list) => list.id !== listId))
      void queryClient.invalidateQueries({ queryKey: ["lists"], exact: true }) // not awaited: the page can leave now
    },
  })
}
