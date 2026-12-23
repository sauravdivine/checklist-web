import { useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"

import { api } from "@/lib/api"
import type { ChatMessage, ChatReply } from "@/features/assistant/types"

export const MAX_MESSAGE_LENGTH = 2000 // the backend refuses longer messages

// ChatMessage without its id. `T extends unknown` makes Omit work on each member of the union separately.
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never

type Ask = { message: string; conversationId: string | null; chat: number }

// One assistant conversation. Called in AppLayout, so the home drawer and the list page's Assistant tab show the
// same chat, and going from one page to another keeps it. A page reload starts a new chat (the backend keeps the
// history in memory only, and drops it after 30 minutes anyway).
export function useAssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const nextId = useRef(1) // React keys for the messages
  // Goes up on every "New chat". A reply that comes back for an older chat is thrown away.
  const chat = useRef(0)

  function append(message: WithoutId<ChatMessage>) {
    const id = nextId.current++ // outside the updater: React may call an updater twice
    setMessages((all) => [...all, { ...message, id } as ChatMessage])
  }

  const ask = useMutation({
    mutationKey: ["assistant-chat"],
    // Only the new message goes to the server: the server keeps the history, so the browser cannot fake it.
    mutationFn: ({ message, conversationId }: Ask) =>
      api<ChatReply>("/assistant/chat", {
        method: "POST",
        body: conversationId ? { message, conversationId } : { message },
      }),
    onSuccess: (data, sent) => {
      if (sent.chat !== chat.current) return
      // A different id back means the server forgot the old one (30 minutes idle, or a restart).
      if (sent.conversationId && data.conversationId !== sent.conversationId) {
        append({ role: "notice", text: "This is a new conversation. I no longer remember the messages above." })
      }
      setConversationId(data.conversationId)
      append({ role: "assistant", text: data.reply, toolCalls: data.toolCalls })
      // No cache update here: what the assistant changed comes in through the live updates, like anyone's change.
    },
  })

  // One request at a time: the server would mix up two turns of the same conversation.
  function send(text: string) {
    const message = text.trim()
    if (!message || ask.isPending) return
    append({ role: "user", text: message })
    ask.mutate({ message, conversationId, chat: chat.current })
  }

  // Sends the failed message again. It is still on screen, so it is not added a second time.
  function retry() {
    if (ask.variables && !ask.isPending) ask.mutate(ask.variables)
  }

  function newChat() {
    chat.current++
    ask.reset() // forgets pending and error at once, even if a request is still on its way
    setMessages([])
    setConversationId(null)
  }

  return {
    messages,
    pending: ask.isPending,
    error: ask.error,
    send,
    retry,
    newChat,
  }
}

export type AssistantChatState = ReturnType<typeof useAssistantChat>
