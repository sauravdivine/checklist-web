import { useEffect, useEffectEvent, useRef, type RefObject } from "react"
import { Check, Pencil, Trash2 } from "lucide-react"

import { DeleteDialog } from "@/features/lists/DeleteDialog"
import { RenameDialog } from "@/features/lists/RenameDialog"
import type { Item } from "@/features/lists/types"

const DONE_COLOURS = ["bg-tile-yellow", "bg-tile-blue", "bg-tile-lavender"]

// On phones the two icons always show, so they are 44px high but a little narrower.
const ROW_ICON =
  "show-on-hover relative inline-flex size-9 flex-none cursor-pointer items-center justify-center rounded-full outline-none after:absolute after:-inset-y-1 after:inset-x-0 hover:bg-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/50"

type ItemRowProps = {
  item: Item
  colourIndex: number
  doneBy: string // "Done by you", "Done by Priya", or "Done" when that person has left the list
  onToggle: () => void
  onRename: (title: string) => Promise<unknown>
  onDelete: () => Promise<unknown>
  focusAfterDelete: RefObject<HTMLElement | null>
  justAdded?: boolean // added from this page: scroll it into view when it first shows (D73)
  onRevealed?: () => void
}

export function ItemRow({
  item,
  colourIndex,
  doneBy,
  onToggle,
  onRename,
  onDelete,
  focusAfterDelete,
  justAdded = false,
  onRevealed,
}: ItemRowProps) {
  // The add box sticks to the bottom of the screen, so you may add an item while the end of a long list is out of
  // view. The new row arrives with the refetch, after the add itself, so the row scrolls itself in when it shows up.
  // scroll-mb keeps it above the add box; "nearest" does nothing if it is already in view.
  // onRevealed is an effect event: the page passes a new function on every render, so the effect depends only on
  // justAdded and runs when that turns on. (React in development may still run it twice on mount: same row, no harm.)
  const rowRef = useRef<HTMLLIElement>(null)
  const revealed = useEffectEvent(() => onRevealed?.())
  useEffect(() => {
    if (!justAdded) return
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    rowRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" })
    revealed()
  }, [justAdded])

  return (
    <li
      ref={rowRef}
      className={`group flex scroll-mb-28 items-center gap-3.5 rounded-xl px-4 py-2.75 ${item.done ? DONE_COLOURS[colourIndex % DONE_COLOURS.length] : "bg-muted"}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={`${item.done ? "Mark as not done" : "Mark as done"}: ${item.title}`}
        // after: makes the touch area 44px while the circle stays 30px
        className={`relative inline-flex size-7.5 flex-none cursor-pointer items-center justify-center rounded-full outline-none after:absolute after:-inset-1.75 focus-visible:ring-3 focus-visible:ring-ring/50 transition-colors duration-150 ${item.done ? "bg-success text-ink-foreground hover:bg-success/85" : "border-2 border-check-border bg-background hover:border-foreground"}`}
      >
        {item.done && <Check aria-hidden="true" className="size-[15px]" strokeWidth={3.2} />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={`font-bold wrap-anywhere ${item.done ? "line-through" : ""}`}>{item.title}</div>
        {item.done && <div className="text-xs text-muted-foreground">{doneBy}</div>}
      </div>
      <div className="flex flex-none">
        <RenameDialog what="item" title={item.title} onSave={onRename}>
          <button type="button" aria-label={`Rename: ${item.title}`} title="Rename" className={ROW_ICON}>
            <Pencil aria-hidden="true" className="size-4" />
          </button>
        </RenameDialog>
        <DeleteDialog
          heading="Delete this item?"
          text={`“${item.title}” will be deleted. This cannot be undone.`}
          confirmLabel="Delete item"
          onDelete={onDelete}
          focusAfterDelete={focusAfterDelete}
        >
          <button type="button" aria-label={`Delete: ${item.title}`} title="Delete" className={ROW_ICON}>
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </DeleteDialog>
      </div>
    </li>
  )
}
