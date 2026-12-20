import type { Ref } from "react"
import { Bell, Search, Sparkles } from "lucide-react"

import { SAMPLE_UNREAD } from "@/features/today/sample-data"
import { comingSoon } from "@/lib/coming-soon"

type TopBarProps = {
  assistantOpen: boolean
  onToggleAssistant: () => void
  assistantButtonRef: Ref<HTMLButtonElement>
}

// Search and the bell are placeholders (DECISIONS.md O20, BACKLOG.md B14 and B18).
export function TopBar({ assistantOpen, onToggleAssistant, assistantButtonRef }: TopBarProps) {
  return (
    <div className="flex items-center gap-3">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          comingSoon("Search")
        }}
        className="flex h-11 min-w-0 max-w-105 flex-1 items-center gap-2.5 rounded-full border px-4.5 text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
      >
        <Search aria-hidden="true" className="size-4.5 flex-none" />
        <input
          type="search"
          aria-label="Search lists and items"
          placeholder="Find a list or item"
          className="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground max-md:text-base"
        />
      </form>
      <button
        ref={assistantButtonRef}
        type="button"
        aria-expanded={assistantOpen}
        onClick={onToggleAssistant}
        className={`ml-auto inline-flex h-11 flex-none cursor-pointer items-center justify-center gap-2 rounded-full font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:w-11 sm:px-4 ${assistantOpen ? "bg-ink text-ink-foreground" : "bg-tile-lavender"}`}
      >
        <Sparkles aria-hidden="true" className="size-4.5" />
        <span className="max-sm:sr-only">Assistant</span>
      </button>
      <button
        type="button"
        aria-label={`Notifications, ${SAMPLE_UNREAD} unread`}
        onClick={() => comingSoon("Notifications")}
        className="relative inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full border outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Bell aria-hidden="true" className="size-4.75" />
        <span aria-hidden="true" className="absolute top-2.5 right-2.75 size-2.25 rounded-full border-2 border-background bg-destructive" />
      </button>
    </div>
  )
}
