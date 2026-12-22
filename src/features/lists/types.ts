export type List = {
  id: string
  title: string
  ownerId: string
  createdAt: string
  updatedAt: string
}

// GET /lists. memberCount includes the owner, so 1 means "not shared".
export type ListSummary = List & { itemCount: number; doneCount: number; memberCount: number }

// A person with access to a list. The owner comes first.
export type Member = { id: string; name: string; email: string; role: "owner" | "member" }

export type Item = {
  id: string
  title: string
  done: boolean
  doneById: string | null
  createdAt: string
  updatedAt: string
}

// GET /lists/:listId
export type ListDetail = List & { items: Item[]; members: Member[] }
