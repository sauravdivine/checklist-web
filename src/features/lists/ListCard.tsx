import { ArrowRight } from "lucide-react"
import { Link } from "react-router"

import { ProgressBar } from "@/components/ProgressBar"
import type { ListColour } from "@/features/lists/list-colours"
import type { ListSummary } from "@/features/lists/types"

// Avatars of the members come with sharing (BACKLOG.md B8).
export function ListCard({ list, colour }: { list: ListSummary; colour: ListColour }) {
  return (
    <Link
      to={`/lists/${list.id}`}
      className={`${colour.surface} flex w-full min-w-0 flex-col justify-between gap-3.5 rounded-card p-4.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="line-clamp-2 min-w-0 text-base/normal font-bold wrap-anywhere">{list.title}</span>
        <span className="text-xs/6 font-semibold whitespace-nowrap opacity-80">
          {list.doneCount} of {list.itemCount}
          <span className="sr-only"> done</span>
        </span>
      </div>
      <ProgressBar done={list.doneCount} total={list.itemCount} fill={colour.fill} track={colour.track} />
      <span aria-hidden="true" className="inline-flex items-center gap-1 self-end text-xs font-semibold opacity-85">
        Open <ArrowRight className="size-3.5" />
      </span>
    </Link>
  )
}
