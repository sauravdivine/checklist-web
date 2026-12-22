import { ChevronDown } from "lucide-react"

import type { ListChip } from "@/features/lists/filter-lists"
import { comingSoon } from "@/lib/coming-soon"

const PILL =
  "relative inline-flex h-7.5 cursor-pointer items-center rounded-full px-3 text-xs font-bold outline-none after:absolute after:-inset-y-1.75 after:inset-x-0 focus-visible:ring-3 focus-visible:ring-ring/50"

const CHIPS: { value: ListChip; label: string }[] = [
  { value: "all", label: "All" },
  { value: "mine", label: "Mine" },
  { value: "shared", label: "Shared" },
]

// The chips filter the rows below them, not the cards (DECISIONS.md D64). Sorting is a placeholder (BACKLOG.md B20).
export function ListFilters({ chip, onChipChange }: { chip: ListChip; onChipChange: (chip: ListChip) => void }) {
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-3.5">
      <div role="group" aria-label="Filter lists" className="flex gap-1.5">
        {CHIPS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={chip === value}
            onClick={() => onChipChange(value)}
            className={`${PILL} transition-colors duration-150 ${chip === value ? "bg-ink text-ink-foreground" : "bg-muted hover:bg-row-hover"}`}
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
