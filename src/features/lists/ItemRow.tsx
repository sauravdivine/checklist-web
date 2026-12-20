import type { RefObject } from "react"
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
  doneByYou: boolean
  onToggle: () => void
  onRename: (title: string) => Promise<unknown>
  onDelete: () => Promise<unknown>
  focusAfterDelete: RefObject<HTMLElement | null>
}

export function ItemRow({
  item,
  colourIndex,
  doneByYou,
  onToggle,
  onRename,
  onDelete,
  focusAfterDelete,
}: ItemRowProps) {
  return (
    <li
      className={`group flex items-center gap-3.5 rounded-xl px-4 py-2.75 ${item.done ? DONE_COLOURS[colourIndex % DONE_COLOURS.length] : "bg-muted"}`}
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
        {/* Only doneById exists today. Names of other people come with sharing (BACKLOG.md B9). */}
        {item.done && <div className="text-xs text-muted-foreground">{doneByYou ? "Done by you" : "Done"}</div>}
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
