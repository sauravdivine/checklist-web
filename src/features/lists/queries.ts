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
// 1. onMutate: cancelQueries, keep the old list, write the tick with setQueryData, return the old list
// 2. onError: put the old list back
// 3. onSettled: invalidate, so the server has the last word
export const useToggleItem = (listId: string) => {
  const queryClient = useQueryClient();
  const listKey = ["lists", listId]
  return useMutation({
    mutationFn: ({ itemId, done }: { itemId: string; done: boolean }) => api<Item>(`/lists/${listId}/items/${itemId}`, { method: "PATCH", body: { done } }),
    onMutate: async ({ itemId, done }) => {
      await queryClient.cancelQueries({ queryKey: listKey })                
      const previous = queryClient.getQueryData<ListDetail>(listKey)        // 2
      queryClient.setQueryData<ListDetail>(listKey, (old) =>                // 3
        old && {
          ...old,
          items: old.items.map((item) => (item.id === itemId ? { ...item, done } : item)),
        },
      )
      return { previous }                                                   
    },
    onError: (_error, _input, result) => {
      queryClient.setQueryData<ListDetail>(listKey, result?.previous)},
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["lists"] })
  })
}
