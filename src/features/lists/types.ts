export type List = {
  id: string
  title: string
  ownerId: string
  createdAt: string
  updatedAt: string
}

// GET /lists
export type ListSummary = List & { itemCount: number; doneCount: number }

export type Item = {
  id: string
  title: string
  done: boolean
  doneById: string | null
  createdAt: string
  updatedAt: string
}

// GET /lists/:listId
export type ListDetail = List & { items: Item[] }
