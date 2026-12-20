import { useState } from "react"
import { Menu, X } from "lucide-react"
import { Dialog } from "radix-ui"

import { Logo } from "@/components/Logo"
import { SideMenu, type SideMenuProps } from "@/components/SideMenu"

const ICON_BUTTON =
  "inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

// Phones only: a bar with the logo, and the side menu in a drawer. Not in the design files (DECISIONS.md D44).
export function MobileMenu(props: SideMenuProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex items-center justify-between border-b px-5 py-3 md:hidden">
      <Logo />
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger aria-label="Open menu" className={ICON_BUTTON}>
          <Menu aria-hidden="true" className="size-5" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 md:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 right-0 z-50 w-72 max-w-[85%] overflow-y-auto bg-background text-sm/normal text-foreground shadow-drawer outline-none md:hidden"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <SideMenu {...props} onNavigate={() => setOpen(false)} />
            <Dialog.Close aria-label="Close menu" className={`${ICON_BUTTON} absolute top-5 right-4.5`}>
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
