import { ListChecks, Sparkles } from "lucide-react"
import { Link } from "react-router"

import { Logo } from "@/components/Logo"
import { ThemeSwitch } from "@/components/ThemeSwitch"
import { AccountMenu } from "@/features/auth/AccountMenu"

const ITEM =
  "flex items-center gap-3 rounded-lg px-3.5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const ACTIVE = "bg-tile-blue font-bold"
const INACTIVE = "font-semibold hover:bg-muted"

export type SideMenuProps = {
  onHome: boolean
  assistantActive: boolean
  onOpenAssistant: () => void
  onNavigate?: () => void // the phone menu closes itself with this
}

// "Shared with me" and Inbox come when the backend has them (BACKLOG.md B11, B14).
export function SideMenu({ onHome, assistantActive, onOpenAssistant, onNavigate }: SideMenuProps) {
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1.5 px-4.5 pt-6.5 pb-5">
      <div className="px-1.5 pb-5">
        <Logo />
      </div>
      <Link
        to="/"
        onClick={onNavigate}
        // A list page belongs to "All lists", but is not that page itself.
        aria-current={onHome ? "page" : "true"}
        className={`${ITEM} ${assistantActive ? INACTIVE : ACTIVE}`}
      >
        <ListChecks aria-hidden="true" className="size-5" />
        All lists
      </Link>
      <button
        type="button"
        onClick={() => {
          onNavigate?.()
          onOpenAssistant()
        }}
        className={`${ITEM} cursor-pointer text-left ${assistantActive ? ACTIVE : INACTIVE}`}
      >
        <Sparkles aria-hidden="true" className="size-5" />
        Assistant
      </button>
      <div className="mt-auto flex flex-col gap-1.5">
        <AccountMenu />
        <ThemeSwitch />
      </div>
    </nav>
  )
}
