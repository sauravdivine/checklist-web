import { NavLink } from "react-router"

import type { ListSummary } from "@/features/lists/types"

// The three cards of the design. The open card gets a shadow in its own colour.
const COLOURS = [
  {
    card: "bg-brand-blue text-ink-foreground",
    shadow: "aria-[current=page]:shadow-[0_12px_24px_color-mix(in_srgb,var(--brand-blue)_30%,transparent)]",
    on: "bg-ink-foreground",
    off: "bg-ink-foreground/35",
  },
  {
    card: "bg-ink text-ink-foreground",
    shadow: "aria-[current=page]:shadow-[0_12px_24px_color-mix(in_srgb,var(--ink)_30%,transparent)]",
    on: "bg-primary",
    off: "bg-ink-foreground/25",
  },
  {
    card: "bg-primary text-primary-foreground",
    shadow: "aria-[current=page]:shadow-[0_12px_24px_color-mix(in_srgb,var(--primary)_30%,transparent)]",
    on: "bg-primary-foreground",
    off: "bg-primary-foreground/25",
  },
]

const SEGMENTS = 6

// The last segment only fills when everything is done, so 8 of 9 never looks finished.
function filledSegments(done: number, total: number) {
  if (total > 0 && done === total) return SEGMENTS
  return total === 0 ? 0 : Math.min(SEGMENTS - 1, Math.ceil((done / total) * SEGMENTS))
}

export function ListCard({ list, colourIndex }: { list: ListSummary; colourIndex: number }) {
  const colour = COLOURS[colourIndex % COLOURS.length]
  const filled = filledSegments(list.doneCount, list.itemCount)

  return (
    <NavLink
      to={`/lists/${list.id}`}
      className={`${colour.card} ${colour.shadow} flex min-w-0 flex-col justify-between gap-3.5 rounded-card p-4.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="line-clamp-2 min-w-0 text-base/[1.3] font-bold wrap-anywhere">{list.title}</span>
        <span className="text-xs font-semibold whitespace-nowrap opacity-80">
          {list.doneCount} of {list.itemCount}
          <span className="sr-only"> done</span>
        </span>
      </div>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span key={i} className={`h-[5px] flex-1 rounded-full ${i < filled ? colour.on : colour.off}`} />
        ))}
      </div>
    </NavLink>
  )
}
