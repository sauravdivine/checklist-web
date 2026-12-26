import type { ReactNode, RefObject } from "react"
import { Dialog } from "radix-ui"

type FlyoutProps = {
  open: boolean
  onClose: () => void
  container: HTMLElement | null // the area it covers, so the side menu stays visible
  initialFocus?: RefObject<HTMLElement | null> // where the cursor goes on open; without it, Radix picks the first control
  returnFocusTo: RefObject<HTMLElement | null>
  children: ReactNode
}

// A panel that slides in from the right, over the page: the assistant drawer on home, and a list's panel below
// 1280px (D68, D72). Not modal and no overlay: it stays open while you use the page, until its X or Esc.
// The children bring their own Dialog.Title and Dialog.Description: Radix names the panel from them.
export function Flyout({ open, onClose, container, initialFocus, returnFocusTo, children }: FlyoutProps) {
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal container={container}>
        <Dialog.Content
          // A click or focus on the page behind does not close it. Without this a non-modal dialog still would.
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            if (!initialFocus?.current) return
            event.preventDefault()
            initialFocus.current.focus()
          }}
          // The button that opened it may be gone (the phone menu closes itself), so focus goes back by hand.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (returnFocusTo.current?.isConnected) returnFocusTo.current.focus()
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l bg-background shadow-drawer outline-none sm:w-100 md:absolute"
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
