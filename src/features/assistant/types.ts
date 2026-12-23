// POST /assistant/chat (checklist-api docs/frontend-handoff.md, "Assistant chat").

export type ToolCall = { name: string; ok: boolean }

export type ChatReply = { conversationId: string; reply: string; toolCalls: ToolCall[] }

// What the chat shows. A "notice" is a line from the app itself, not from either side.
export type ChatMessage =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; text: string; toolCalls: ToolCall[] }
  | { id: number; role: "notice"; text: string }

// A ready-made request: `label` is shown on the button, `message` is what gets sent.
export type Suggestion = { label: string; message: string }
