import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query"

import type { Item, List, ListDetail, ListSummary } from "@/features/lists/types"

// TODO(owner): replace each stub with a real hook (useQuery, useMutation, useQueryClient).
// The screens only use the fields picked below, so they work as soon as the hooks do.

type Query<T> = Pick<UseQueryResult<T>, "data" | "isPending" | "isError" | "error" | "refetch">
type Mutation<T, Input> = Pick<UseMutationResult<T, Error, Input>, "mutate" | "isPending">

const loading = {
  data: undefined,
  isPending: true,
  isError: false,
  error: null,
  refetch: () => Promise.reject(new Error("Not written yet (src/features/lists/queries.ts)")),
}
const idle = { mutate: () => {}, isPending: false }

// GET /lists. Query key: ["lists"]
export const useLists: () => Query<ListSummary[]> = () => loading

// GET /lists/:listId. Query key: ["lists", listId]
export const useList: (listId: string) => Query<ListDetail> = () => loading

// POST /lists { title }. Afterwards ["lists"] is out of date.
export const useCreateList: () => Mutation<List, string> = () => idle

// POST /lists/:listId/items { title }. Afterwards the open list AND the counts on the cards are out of date.
export const useAddItem: (listId: string) => Mutation<Item, string> = () => idle

// PATCH /lists/:listId/items/:itemId { done }. Optimistic:
// 1. onMutate: cancelQueries, keep the old list, write the tick with setQueryData, return the old list
// 2. onError: put the old list back
// 3. onSettled: invalidate, so the server has the last word
export const useToggleItem: (listId: string) => Mutation<Item, { itemId: string; done: boolean }> = () => idle
