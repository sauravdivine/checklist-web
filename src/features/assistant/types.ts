// POST /assistant/chat (checklist-api docs/frontend-handoff.md, "Assistant chat").

export type ToolCall = { name: string; ok: boolean }

// Share and delete are only proposed by the assistant. Each proposal comes with the reply, and nothing happens
// until the user clicks Confirm on its card. Every field comes from the server, not from the model's text.
type ActionBase = { id: string; summary: string; listId: string; listTitle: string; expiresAt: string }

export type PendingAction =
  | (ActionBase & { type: "share_list"; email: string })
  | (ActionBase & { type: "delete_list" })
  | (ActionBase & { type: "delete_item"; itemId: string; itemTitle: string })

export type ChatReply = {
  conversationId: string
  reply: string
  toolCalls: ToolCall[]
  pendingActions: PendingAction[]
}

// POST /assistant/actions/:id/confirm. `link` is set when the shared email has no account yet.
export type ConfirmResult = { message: string; link: string | null }

// Where a confirm card is. No entry means it waits for a click. A confirm is final whatever happens: the server
// uses the action up before it runs it, so a failed one cannot be tried again.
export type ActionState =
  | { status: "working"; doing: "confirm" | "cancel" }
  | { status: "done"; link: string | null }
  | { status: "cancelled" }
  | { status: "expired" }
  | { status: "failed"; reason: string }

// The reply while it streams in: a line per tool the assistant runs, and the text so far. Thrown away on `done`,
// when the final message (text, chips, cards) replaces it.
export type Step = { name: string; status: "running" | "done" | "failed" }
export type LiveReply = { steps: Step[]; text: string }

// What the chat shows. A "notice" is a line from the app itself, not from either side.
export type ChatMessage =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string; toolCalls: ToolCall[]; actions: PendingAction[] }
  | { id: number; role: "notice"; text: string }

// A ready-made request: `label` is shown on the button, `message` is what gets sent.
export type Suggestion = { label: string; message: string }
