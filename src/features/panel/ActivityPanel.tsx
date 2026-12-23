import { Bell } from "lucide-react"

import { EmptyState } from "@/components/EmptyState"
import { PersonAvatar } from "@/components/PersonAvatar"
import { useLists } from "@/features/lists/queries"
import { SAMPLE_ACTIVITY } from "@/features/panel/sample-activity"

// The Activity tab on home. Sample rows until the backend has notifications (BACKLOG.md B14), and it says so.
// Rows: "Recent activity" of design/wide-3.dc.html (that panel is gone, D68).
export function ActivityPanel() {
  const { data: lists } = useLists()
  // Day one, no lists: nothing can have happened, so no sample data (design/empty-states.dc.html).
  if (lists?.length === 0) {
    return (
      <EmptyState icon={Bell} tile="bg-tile-lavender" title="No activity yet" frame="dashed" className="w-full">
        When you or your friends add and tick items, it shows up here.
      </EmptyState>
    )
  }
  return (
    <>
      <div className="flex w-full items-center justify-between">
        <h2 className="text-xl font-extrabold">Recent activity</h2>
        <span className="rounded-full bg-tile-lavender px-2.5 py-0.5 text-xs font-bold">Sample data</span>
      </div>
      <ul className="flex w-full flex-col gap-2">
        {SAMPLE_ACTIVITY.map(({ person, text, detail, tile }) => (
          <li key={person.name + text} className={`${tile} flex items-start gap-3 rounded-xl p-3`}>
            <PersonAvatar {...person} className="size-8 text-[15px]" />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold wrap-anywhere">
                {person.name} {text}
              </div>
              <div className="text-xs text-muted-foreground">{detail}</div>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
