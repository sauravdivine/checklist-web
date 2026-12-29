import { useEffect, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { api, ApiError } from "@/lib/api"
import { ConnectionLost, RateLimited, streamChat } from "@/features/assistant/stream-chat"
import type { ActionState, ChatMessage, ConfirmResult, LiveReply, PendingAction, Step } from "@/features/assistant/types"

export const MAX_MESSAGE_LENGTH = 2000 // the backend refuses longer messages

// ChatMessage without its id. `T extends unknown` makes Omit work on each member of the union separately.
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never

type Ask = { message: string; conversationId: string | null; chat: number; bubble: number } // bubble: the id of its message
type Decision = { action: PendingAction; doing: "confirm" | "cancel" }

// The backend's answer for an action that was used already, is older than 10 minutes, or was lost in a restart.
// A list that is gone is a 404 as well, so the message tells the two apart.
const EXPIRED = "Action not found or expired"

// One assistant conversation. Called in AppLayout, so the home drawer and the list page's Assistant tab show the
// same chat, and going from one page to another keeps it. A page reload starts a new chat (the backend keeps the
// history in memory only, and drops it after 30 minutes anyway).
export function useAssistantChat() {
  const queryClient = useQueryClient()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  // The confirm cards, by action id. Here and not in the card: the drawer and the list tab draw the chat in two
  // different places, and the card's state must survive moving from one to the other.
  const [actionStates, setActionStates] = useState<Record<string, ActionState>>({})
  const [conversationId, setConversationId] = useState<string | null>(null)
  // The reply being streamed in, or null. Replaced by the final message on `done`.
  const [live, setLive] = useState<LiveReply | null>(null)
  const nextId = useRef(1) // React keys for the messages
  // Goes up on every "New chat". A reply that comes back for an older chat is thrown away.
  const chat = useRef(0)
  // Stops the request on its way: on New chat, and when the layout goes (log out). Not when the drawer closes:
  // the chat lives here, so the reply keeps coming in and is there when it opens again. The server finishes the
  // turn even after an abort, so its changes still arrive through the live updates.
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  function append(message: WithoutId<ChatMessage>) {
    const id = nextId.current++ // outside the updater: React may call an updater twice
    setMessages((all) => [...all, { ...message, id } as ChatMessage])
    return id
  }

  const ask = useMutation({
    mutationKey: ["assistant-chat"],
    // Only the new message goes to the server: the server keeps the history, so the browser cannot fake it.
    mutationFn: ({ message, conversationId, chat: sentIn }: Ask) => {
      const controller = new AbortController()
      request.current = controller
      // Events of an older chat (New chat came in between) change nothing.
      const update = (change: (reply: LiveReply) => LiveReply) => {
        if (sentIn === chat.current) setLive((reply) => change(reply ?? { steps: [], text: "" }))
      }
      return streamChat(
        conversationId ? { message, conversationId } : { message },
        {
          onToolStart: (name) => update((reply) => ({ ...reply, steps: [...reply.steps, { name, status: "running" }] })),
          onToolDone: (name, ok) => update((reply) => ({ ...reply, steps: finishStep(reply.steps, name, ok) })),
          onText: (text) => update((reply) => ({ ...reply, text: reply.text + text })),
        },
        controller.signal,
      )
    },
    onError: (error, sent) => {
      // Too many messages: the server did not take this one, so its bubble goes. The box gets the text back (send).
      if (error instanceof RateLimited && sent.chat === chat.current) {
        setMessages((all) => all.filter((message) => message.id !== sent.bubble))
      }
    },
    onSettled: (_reply, _error, sent) => {
      if (sent.chat === chat.current) setLive(null) // in the same render as the final message or the error
    },
    onSuccess: (data, sent) => {
      if (sent.chat !== chat.current) return
      // A different id back means the server forgot the old one (30 minutes idle, or a restart).
      if (sent.conversationId && data.conversationId !== sent.conversationId) {
        append({ role: "notice", text: "This is a new conversation. I no longer remember the messages above." })
      }
      setConversationId(data.conversationId)
      // `reply` is the final text, not the pieces streamed so far: those can hold in-between text ("Let me look
      // that up."), and the server adds endings it does not stream ("(reply cut short)").
      append({ role: "assistant", text: data.reply, toolCalls: data.toolCalls, actions: data.pendingActions })
      // No cache update here: what the assistant changed comes in through the live updates, like anyone's change.
    },
  })

  function setActionState(id: string, state: ActionState | null) {
    setActionStates((all) => {
      const next = { ...all }
      if (state) next[id] = state
      else delete next[id]
      return next
    })
  }

  // The ids of the actions on their way to the server. A ref, not the state: a quick double click comes before the
  // next render, and the second request would get "expired" back and overwrite "done".
  const sending = useRef(new Set<string>())

  // Confirm or Cancel on a card. Only this click runs a share or a delete: no model is involved, so the model can
  // never approve its own proposal. The callbacks are on the hook, not on mutate(), so each of several cards
  // clicked at once gets its own result (mutate() callbacks fire only for the latest call).
  const decide = useMutation({
    mutationKey: ["assistant-action"],
    mutationFn: ({ action, doing }: Decision) =>
      api<ConfirmResult | undefined>(`/assistant/actions/${action.id}/${doing}`, { method: "POST" }),
    onMutate: ({ action, doing }) => setActionState(action.id, { status: "working", doing }),
    onSuccess: (result, { action, doing }) => {
      if (doing === "cancel") return setActionState(action.id, { status: "cancelled" })
      setActionState(action.id, { status: "done", link: result?.link ?? null })
      // A new invite sends the owner no live update, so mark the list's invites as old. Today the People tab
      // fetches them again anyway when it opens (it is never on screen with the chat), but this keeps it right if
      // that changes. Deletes need nothing: list.deleted and item.deleted come in like anyone's change.
      if (action.type === "share_list") {
        void queryClient.invalidateQueries({ queryKey: ["lists", action.listId, "invites"] })
      }
    },
    onError: (error, { action, doing }) => {
      if (error instanceof ApiError && error.status === 404 && error.message === EXPIRED) {
        return setActionState(action.id, { status: "expired" })
      }
      if (doing === "cancel") {
        // Nothing was done and the action is still there, so the card can wait for a click again.
        setActionState(action.id, null)
        return toast.error("Could not cancel. Please try again.")
      }
      // The server used the action up, so it cannot be tried again. Without an answer (a network error) we
      // cannot know whether the change happened.
      const reason =
        error instanceof ApiError ? error.message : "No answer from the server. Look at your lists to see if it happened."
      setActionState(action.id, { status: "failed", reason })
    },
    onSettled: (_result, _error, { action }) => sending.current.delete(action.id),
  })

  function decideAction(action: PendingAction, doing: Decision["doing"]) {
    if (sending.current.has(action.id) || actionStates[action.id]) return
    sending.current.add(action.id)
    decide.mutate({ action, doing })
  }

  // One request at a time: the server would mix up two turns of the same conversation.
  // Resolves with the message when the server said "too fast" (429): it was not sent, so the box gets it back.
  // Otherwise with null; other errors show in the error card.
  async function send(text: string): Promise<string | null> {
    const message = text.trim()
    if (!message || ask.isPending) return null
    const sentIn = chat.current
    const bubble = append({ role: "user", text: message })
    try {
      await ask.mutateAsync({ message, conversationId, chat: sentIn, bubble })
    } catch (error) {
      if (error instanceof RateLimited && sentIn === chat.current) return message
    }
    return null
  }

  // Sends the failed message again. It is still on screen, so it is not added a second time.
  // Never after a lost connection: the server finished that turn, and the tools would run twice.
  // Nor after "too fast": that message was taken back into the box, so there is nothing on screen to resend.
  function retry() {
    const blocked = ask.error instanceof ConnectionLost || ask.error instanceof RateLimited
    if (ask.variables && !ask.isPending && !blocked) ask.mutate(ask.variables)
  }

  function newChat() {
    chat.current++
    request.current?.abort()
    setLive(null)
    ask.reset() // forgets pending and error at once, even if a request is still on its way
    setMessages([])
    setActionStates({}) // the cards go with the chat. Their actions expire on the server by themselves
    setConversationId(null)
  }

  return {
    messages,
    live,
    pending: ask.isPending,
    error: ask.error,
    send,
    retry,
    newChat,
    actionStates,
    confirmAction: (action: PendingAction) => decideAction(action, "confirm"),
    cancelAction: (action: PendingAction) => decideAction(action, "cancel"),
  }
}

// tool_done names the tool, not the step: tick off the oldest step of that tool still running.
function finishStep(steps: Step[], name: string, ok: boolean) {
  const index = steps.findIndex((step) => step.name === name && step.status === "running")
  if (index === -1) return steps
  return steps.map((step, at): Step => (at === index ? { name, status: ok ? "done" : "failed" } : step))
}

export type AssistantChatState = ReturnType<typeof useAssistantChat>
