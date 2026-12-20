import { ChevronDown } from "lucide-react"

import { comingSoon } from "@/lib/coming-soon"

const PILL =
  "relative inline-flex h-7.5 cursor-pointer items-center rounded-full px-3 text-xs font-bold outline-none after:absolute after:-inset-y-1.75 after:inset-x-0 focus-visible:ring-3 focus-visible:ring-ring/50"

// Placeholders: "All" and "Newest first" are what the page shows today (BACKLOG.md B11 and B20).
export function ListFilters() {
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-3.5">
      <div role="group" aria-label="Filter lists" className="flex gap-1.5">
        <button type="button" aria-pressed="true" className={`${PILL} bg-ink text-ink-foreground`}>
          All
        </button>
        {["Mine", "Shared"].map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed="false"
            onClick={() => comingSoon("Filtering lists")}
            className={`${PILL} bg-muted`}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Sort: newest first"
        onClick={() => comingSoon("Sorting lists")}
        className={`${PILL} gap-1 border`}
      >
        Newest first
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  )
}
