import type { Item, List, Member } from "@/features/lists/types"
import type { InboxInvite } from "@/features/share/types"

// Every live update GET /events can send (backend: src/events/events.types.ts).
// Each one carries the changed data, so the cache can be patched without a refetch.
export type LiveEvent =
  | { type: "item.created"; listId: string; item: Item }
  | { type: "item.updated"; listId: string; item: Item }
  | { type: "item.deleted"; listId: string; itemId: string }
  | { type: "list.created"; listId: string; list: List }
  | { type: "list.renamed"; listId: string; list: List }
  | { type: "list.deleted"; listId: string }
  | { type: "member.joined"; listId: string; member: Member }
  | { type: "member.removed"; listId: string; userId: string }
  | { type: "invite.received"; invite: InboxInvite }
  | { type: "invite.removed"; listId: string; inviteId: string }
