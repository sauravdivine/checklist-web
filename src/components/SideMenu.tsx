import type { ReactNode } from "react"
import { Bell, ListChecks, Sparkles, Users } from "lucide-react"
import { Tooltip } from "radix-ui"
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

// rail: the menu at the side of the page, which shows icons only below 992px (D72). Without it (the phone menu)
// the labels always show. The labels stay in the page for screen readers (sr-only), so each icon keeps its name.
type MenuProps = SideMenuProps & { rail?: boolean }

// "Shared with me" is its own page (/shared). Inbox opens the invites sent to you.
export function SideMenu({ onHome, assistantActive, onOpenAssistant, onNavigate, rail = false }: MenuProps) {
  const count = useInbox().data?.length ?? 0
  const sharedActive = useMatch("/shared") !== null && !assistantActive
  const item = rail ? `${ITEM} max-lg:justify-center max-lg:px-0` : ITEM
  const label = rail ? "max-lg:sr-only" : undefined
  return (
    <Tooltip.Provider delayDuration={300}>
    <nav aria-label="Main" className={`flex h-full flex-col gap-1.5 px-4.5 pt-6.5 pb-5 ${rail ? "max-lg:px-3" : ""}`}>
      <div className={`px-1.5 pb-5 ${rail ? "max-lg:flex max-lg:justify-center max-lg:px-0" : ""}`}>
        <Logo iconOnlyBelowLg={rail} />
      </div>
      <RailTip rail={rail} label="All lists">
      <Link
        to="/"
        onClick={onNavigate}
        // A list page belongs to "All lists", but is not that page itself.
        aria-current={onHome ? "page" : sharedActive ? undefined : "true"}
        className={`${item} ${assistantActive || sharedActive ? INACTIVE : ACTIVE}`}
      >
        <ListChecks aria-hidden="true" className="size-5" />
        <span className={label}>All lists</span>
      </Link>
      </RailTip>
      <RailTip rail={rail} label="Shared with me">
      <Link
        to="/shared"
        onClick={onNavigate}
        aria-current={sharedActive ? "page" : undefined}
        className={`${item} ${sharedActive ? ACTIVE : INACTIVE}`}
      >
        <Users aria-hidden="true" className="size-5" />
        <span className={label}>Shared with me</span>
      </Link>
      </RailTip>
      <InboxPopover side="right" align="start" onNavigate={onNavigate}>
        <RailTip rail={rail} label="Inbox">
        <button
          type="button"
          aria-label={count > 0 ? `Inbox, ${count} new` : undefined}
          className={`${item} relative cursor-pointer text-left ${INACTIVE}`}
        >
          <Bell aria-hidden="true" className="size-5" />
          <span className={label}>Inbox</span>
          {count > 0 && (
            // In the rail the count sits on the corner of the bell.
            <span
              className={`ml-auto inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground ${rail ? "max-lg:absolute max-lg:top-1 max-lg:right-1 max-lg:h-4.5 max-lg:min-w-4.5 max-lg:px-1 max-lg:text-[11px]" : ""}`}
            >
              {count}
            </span>
          )}
        </button>
        </RailTip>
      </InboxPopover>
      <RailTip rail={rail} label="Assistant">
      <button
        type="button"
        onClick={() => {
          onNavigate?.()
          onOpenAssistant()
        }}
        className={`${item} cursor-pointer text-left ${assistantActive ? ACTIVE : INACTIVE}`}
      >
        <Sparkles aria-hidden="true" className="size-5" />
        <span className={label}>Assistant</span>
      </button>
      </RailTip>
      <div className="mt-auto flex flex-col gap-1.5">
        <AccountMenu rail={rail} />
        <ThemeSwitch rail={rail} />
      </div>
    </nav>
    </Tooltip.Provider>
  )
}

// The item's name next to its icon, on hover and on keyboard focus, while the rail shows icons only.
// lg:hidden: from 992px the name is written in the menu, so the tip is not shown.
function RailTip({ rail, label, children }: { rail: boolean; label: string; children: ReactNode }) {
  if (!rail) return children
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          className="z-50 rounded-md bg-ink px-2.5 py-1.5 text-xs font-bold text-ink-foreground shadow-dialog lg:hidden"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
