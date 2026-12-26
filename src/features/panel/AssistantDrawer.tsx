import { useRef, type RefObject } from "react"
import { Sparkles, X } from "lucide-react"
import { Dialog } from "radix-ui"

import { AssistantChat } from "@/features/assistant/AssistantChat"
import type { AssistantChatState } from "@/features/assistant/useAssistantChat"
import { Flyout } from "@/features/panel/Flyout"

type AssistantDrawerProps = {
  open: boolean
  onClose: () => void
  container: HTMLElement | null
  returnFocusTo: RefObject<HTMLElement | null>
  chat: AssistantChatState
}

// The assistant on home and Shared with me below 1280px. Design: design/home-o3-assistant.dc.html.
export function AssistantDrawer({ open, onClose, container, returnFocusTo, chat }: AssistantDrawerProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  return (
    // Opened to type something, so it starts in the message box, not on the close button.
    <Flyout open={open} onClose={onClose} container={container} initialFocus={inputRef} returnFocusTo={returnFocusTo}>
      <div className="flex h-full flex-col items-start gap-3.5 px-6 py-5.5">
        <div className="flex w-full items-center gap-2.5">
          <span className="inline-flex size-9 flex-none items-center justify-center rounded-md bg-tile-lavender">
            <Sparkles aria-hidden="true" className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <Dialog.Title className="text-lg/normal font-extrabold">Assistant</Dialog.Title>
            <Dialog.Description className="text-xs text-muted-foreground">Works across all your lists</Dialog.Description>
          </div>
          <CloseButton label="Close assistant" />
        </div>
        <AssistantChat chat={chat} inputRef={inputRef} />
      </div>
    </Flyout>
  )
}

export function CloseButton({ label }: { label: string }) {
  return (
    <Dialog.Close
      aria-label={label}
      className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:size-9.5"
    >
      <X aria-hidden="true" className="size-4" />
    </Dialog.Close>
  )
}
