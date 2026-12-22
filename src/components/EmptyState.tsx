import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

type EmptyStateProps = {
  icon: LucideIcon
  tile: string // the colour of the icon square, for example "bg-tile-mint"
  title: string
  children?: ReactNode // the text under the title
  action?: ReactNode
  frame?: "line" | "fill" | "dashed" | "none"
  className?: string
}

const FRAMES = {
  line: "border",
  fill: "bg-muted",
  dashed: "border-2 border-dashed",
  none: "",
}

// The small empty states of design/empty-states.dc.html: icon square, title, one line, maybe an action.
// role="status": when a filter or a search empties the rows, screen readers hear it.
export function EmptyState({ icon: Icon, tile, title, children, action, frame = "none", className = "" }: EmptyStateProps) {
  return (
    <div
      role="status"
      className={`${FRAMES[frame]} flex flex-col items-center justify-center gap-2 rounded-[20px] p-2 py-10 text-center ${className}`}
    >
      <span aria-hidden="true" className={`${tile} inline-flex size-13 items-center justify-center rounded-[17px]`}>
        <Icon className="size-5.5" />
      </span>
      <div className="text-base font-extrabold wrap-anywhere">{title}</div>
      {children && <div className="max-w-72.5 text-[13px] text-muted-foreground">{children}</div>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}
