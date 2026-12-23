import { useRef, type RefObject } from "react"
import { Sparkles, X } from "lucide-react"
import { Dialog } from "radix-ui"

import { AssistantChat } from "@/features/assistant/AssistantChat"
import type { AssistantChatState } from "@/features/assistant/useAssistantChat"

type AssistantDrawerProps = {
  open: boolean
  onClose: () => void
  container: HTMLElement | null // the area it covers, so the side menu stays visible
  returnFocusTo: RefObject<HTMLElement | null>
  chat: AssistantChatState
}

// The assistant on home and Shared with me below 1280px. Design: design/home-o3-assistant.dc.html.
// Not modal and no overlay (D68): it stays open while you use the page, until its X or Esc.
export function AssistantDrawer({ open, onClose, container, returnFocusTo, chat }: AssistantDrawerProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal container={container}>
        <Dialog.Content
          // A click or focus on the page behind does not close it. Without this a non-modal dialog still would.
          onInteractOutside={(event) => event.preventDefault()}
          // Opened to type something, so start in the message box, not on the close button.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            inputRef.current?.focus()
          }}
          // Opened from the phone menu, the clicked button is gone by now, so focus would be lost.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            returnFocusTo.current?.focus()
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col items-start gap-3.5 border-l bg-background px-6 py-5.5 shadow-drawer outline-none sm:w-100 md:absolute"
        >
          <div className="flex w-full items-center gap-2.5">
            <span className="inline-flex size-9 flex-none items-center justify-center rounded-md bg-tile-lavender">
              <Sparkles aria-hidden="true" className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-lg/normal font-extrabold">Assistant</Dialog.Title>
              <Dialog.Description className="text-xs text-muted-foreground">Works across all your lists</Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close assistant"
              className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:size-9.5"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <AssistantChat chat={chat} inputRef={inputRef} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
