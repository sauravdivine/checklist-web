import type { ListSummary } from "@/features/lists/types"

// One colour per list, used by its card, its letter and the top of its page.
// `fill` and `track` are the progress bar on that colour.
const INK_ON_LIGHT = { fill: "bg-foreground", track: "bg-foreground/20" }
const WHITE_ON_DARK = { fill: "bg-ink-foreground", track: "bg-ink-foreground/30" }

const COLOURS = [
  { surface: "bg-brand-blue text-ink-foreground", ...WHITE_ON_DARK },
  { surface: "bg-ink text-ink-foreground", ...WHITE_ON_DARK },
  // Orange stays orange in dark mode, so its bar stays dark too.
  { surface: "bg-primary text-primary-foreground", fill: "bg-primary-foreground", track: "bg-primary-foreground/20" },
  { surface: "bg-tile-yellow text-foreground", ...INK_ON_LIGHT },
  { surface: "bg-tile-mint text-foreground", ...INK_ON_LIGHT },
  { surface: "bg-tile-purple text-foreground", ...INK_ON_LIGHT },
  { surface: "bg-tile-blue text-foreground", ...INK_ON_LIGHT },
  { surface: "bg-tile-lavender text-foreground", ...INK_ON_LIGHT },
]

export type ListColour = (typeof COLOURS)[number]

// `lists` is newest first. Counted from the oldest, so a new list does not change the colour of the others.
export function listColour(lists: ListSummary[], listId: string): ListColour {
  const index = lists.findIndex((list) => list.id === listId)
  return COLOURS[index === -1 ? 0 : (lists.length - 1 - index) % COLOURS.length]
}
