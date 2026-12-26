import type { RefObject } from "react"
import { Dialog } from "radix-ui"

import type { AssistantChatState } from "@/features/assistant/useAssistantChat"
import { CloseButton } from "@/features/panel/AssistantDrawer"
import { Flyout } from "@/features/panel/Flyout"
import type { PanelTab } from "@/features/panel/panel-tabs"
import { RightPanel } from "@/features/panel/RightPanel"

type ListFlyoutProps = {
  tab: PanelTab | null // null: closed
  onTabChange: (tab: PanelTab) => void
  onClose: () => void
  container: HTMLElement | null
  returnFocusTo: RefObject<HTMLElement | null>
  chat: AssistantChatState
  chatInputRef: RefObject<HTMLTextAreaElement | null>
}

// A list's panel below 1280px (D72): the same tabs as the panel on the right of a wide screen, sliding in over the
// page. It used to sit under the list, where you had to scroll past every item to reach it.
// Not in the design: it takes the look of the assistant drawer (design/home-o3-assistant.dc.html).
export function ListFlyout({ tab, onTabChange, onClose, container, returnFocusTo, chat, chatInputRef }: ListFlyoutProps) {
  return (
    <Flyout
      open={tab !== null}
      onClose={onClose}
      container={container}
      // Opened with the Assistant button: start in the message box. Opened with Share: on the People tab.
      initialFocus={tab === "assistant" ? chatInputRef : undefined}
      returnFocusTo={returnFocusTo}
    >
      <Dialog.Title className="sr-only">List panel</Dialog.Title>
      <Dialog.Description className="sr-only">Assistant, activity and people for this list</Dialog.Description>
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        <RightPanel tab={tab ?? "people"} onTabChange={onTabChange} chat={chat} chatInputRef={chatInputRef} />
      </div>
      {/* After the tabs in the page order, so the first Tab press lands on a tab, not on the X. */}
      <div className="absolute top-4.5 right-4.5">
        <CloseButton label="Close panel" />
      </div>
    </Flyout>
  )
}
