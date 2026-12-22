import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { ProgressBar } from "@/components/ProgressBar"
import type { ListColour } from "@/features/lists/list-colours"
import type { ListSummary } from "@/features/lists/types"
import { formatDay } from "@/lib/format-day"

// One list in "All lists". On a phone the progress goes under the name.
// Who: "You", "You and 2" for your shared lists, "Shared with you" for someone else's. The owner's name is not
// in GET /lists, so the design's "Shared by Rahul" waits (BACKLOG.md B8).
export function ListRow({ list, colour, myId }: { list: ListSummary; colour: ListColour; myId: string | undefined }) {
  const others = list.memberCount - 1
  const who = list.ownerId !== myId ? "Shared with you" : others > 0 ? `You and ${others}` : "You"
  return (
    <Link
      to={`/lists/${list.id}`}
      className="grid grid-cols-[minmax(0,1fr)_auto] group items-center gap-x-4 gap-y-2 rounded-xl bg-muted px-4 py-2.75 outline-none transition-colors duration-150 hover:bg-row-hover focus-visible:ring-3 focus-visible:ring-ring/50 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1fr)_auto]"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={`${colour.surface} inline-flex size-7.5 flex-none items-center justify-center rounded-sm text-[13px] font-extrabold`}
        >
          {[...list.title][0].toUpperCase()}
        </span>
        <span className="truncate font-bold">{list.title}</span>
      </span>
      <span className="flex items-center gap-2.5 max-md:order-last max-md:col-span-2">
        <ProgressBar done={list.doneCount} total={list.itemCount} />
        <span className="text-xs font-bold whitespace-nowrap">
          <span aria-hidden="true">
            {list.doneCount}/{list.itemCount}
          </span>
          <span className="sr-only">
            {list.doneCount} of {list.itemCount} done
          </span>
        </span>
      </span>
      <span className="text-[13px] text-muted-foreground max-xl:hidden">{who}</span>
      {/* The created date: the API does not know yet when a list was last changed (BACKLOG.md B20). */}
      <span className="text-[13px] whitespace-nowrap text-muted-foreground">Created {formatDay(list.createdAt)}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 text-muted-foreground transition-[translate,color] duration-150 group-hover:translate-x-0.5 group-hover:text-foreground max-md:hidden motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
      />
    </Link>
  )
}
