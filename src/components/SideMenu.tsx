import { Bell, ListChecks, Sparkles, Users } from "lucide-react"
import { Link, useMatch } from "react-router"

import { Logo } from "@/components/Logo"
import { ThemeSwitch } from "@/components/ThemeSwitch"
import { AccountMenu } from "@/features/auth/AccountMenu"
import { useInbox } from "@/features/share/inbox-queries"
import { InboxPopover } from "@/features/share/InboxPopover"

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

// "Shared with me" is its own page (/shared). Inbox opens the invites sent to you.
export function SideMenu({ onHome, assistantActive, onOpenAssistant, onNavigate }: SideMenuProps) {
  const count = useInbox().data?.length ?? 0
  const sharedActive = useMatch("/shared") !== null && !assistantActive
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1.5 px-4.5 pt-6.5 pb-5">
      <div className="px-1.5 pb-5">
        <Logo />
      </div>
      <Link
        to="/"
        onClick={onNavigate}
        // A list page belongs to "All lists", but is not that page itself.
        aria-current={onHome ? "page" : sharedActive ? undefined : "true"}
        className={`${ITEM} ${assistantActive || sharedActive ? INACTIVE : ACTIVE}`}
      >
        <ListChecks aria-hidden="true" className="size-5" />
        All lists
      </Link>
      <Link
        to="/shared"
        onClick={onNavigate}
        aria-current={sharedActive ? "page" : undefined}
        className={`${ITEM} ${sharedActive ? ACTIVE : INACTIVE}`}
      >
        <Users aria-hidden="true" className="size-5" />
        Shared with me
      </Link>
      <InboxPopover side="right" align="start" onNavigate={onNavigate}>
        <button
          type="button"
          aria-label={count > 0 ? `Inbox, ${count} new` : undefined}
          className={`${ITEM} cursor-pointer text-left ${INACTIVE}`}
        >
          <Bell aria-hidden="true" className="size-5" />
          Inbox
          {count > 0 && (
            <span className="ml-auto inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
              {count}
            </span>
          )}
        </button>
      </InboxPopover>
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
