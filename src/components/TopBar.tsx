import type { Ref } from "react"
import { Bell, Sparkles } from "lucide-react"

import { SearchBox } from "@/components/SearchBox"
import { SAMPLE_UNREAD } from "@/features/today/sample-data"
import { comingSoon } from "@/lib/coming-soon"

type TopBarProps = {
  assistantOpen: boolean
  onToggleAssistant: () => void
  assistantButtonRef: Ref<HTMLButtonElement>
  searchRef: Ref<HTMLInputElement>
}

// The bell is a placeholder (BACKLOG.md B14).
export function TopBar({ assistantOpen, onToggleAssistant, assistantButtonRef, searchRef }: TopBarProps) {
  return (
    <div className="flex items-center gap-3">
      <SearchBox inputRef={searchRef} />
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
