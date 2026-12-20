import { ArrowRight, ListChecks, Sparkles } from "lucide-react"
import { Link } from "react-router"

import { Logo } from "@/components/Logo"
import { Button } from "@/components/ui/button"

const ITEM =
  "flex items-center gap-3 rounded-lg px-3.5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

// "Shared with me", Inbox and People come when the backend has them (BACKLOG.md B11, B12, B14).
export function SideMenu({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1.5 px-5 py-7">
      <div className="px-1.5 pb-5.5">
        <Logo />
      </div>
      <Link to="/" aria-current="page" className={`${ITEM} bg-tile-blue font-bold`}>
        <ListChecks aria-hidden="true" className="size-5" />
        My lists
      </Link>
      <button
        type="button"
        onClick={onOpenAssistant}
        className={`${ITEM} cursor-pointer text-left font-semibold hover:bg-muted`}
      >
        <Sparkles aria-hidden="true" className="size-5" />
        Assistant
      </button>
      <div className="relative mt-auto mb-5.5 rounded-card bg-ink px-4.5 pt-5.5 pb-10 text-ink-foreground max-md:mt-4">
        <div className="text-[17px]/[1.3] font-bold">Tell the assistant what you need</div>
        <div className="mt-2 text-xs opacity-85">Make lists, tick items and share them in plain words.</div>
        <Button
          size="icon"
          aria-label="Open assistant"
          onClick={onOpenAssistant}
          className="absolute -bottom-5.5 left-1/2 -translate-x-1/2"
        >
          <ArrowRight className="size-5" />
        </Button>
      </div>
    </nav>
  )
}
