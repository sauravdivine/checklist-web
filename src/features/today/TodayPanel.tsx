import { useState } from "react"
import { Bell, Send, Sparkles } from "lucide-react"

import { EmptyState } from "@/components/EmptyState"
import { PersonAvatar } from "@/components/PersonAvatar"
import { Button } from "@/components/ui/button"
import { MAX_MESSAGE_LENGTH } from "@/features/assistant/useAssistantChat"
import { useLists } from "@/features/lists/queries"
import {
  SAMPLE_ACTIVITY,
  SAMPLE_PEOPLE,
  SAMPLE_TICKED_TODAY,
} from "@/features/today/sample-data"
import { comingSoon } from "@/lib/coming-soon"

// Right of home on wide screens. Design: design/wide-3.dc.html
// "Left to do" and "Shared lists" are real. The rest is sample data, and says so (BACKLOG.md B21).
// onAsk: opens the assistant drawer and sends the message there.
export function TodayPanel({ onAsk }: { onAsk: (message: string) => void }) {
  const { data: lists } = useLists()
  const [question, setQuestion] = useState("")
  const leftToDo = lists?.reduce((sum, list) => sum + list.itemCount - list.doneCount, 0)
  // Shared both ways: lists I shared with others, and lists others shared with me. memberCount includes the owner.
  const sharedLists = lists?.filter((list) => list.memberCount > 1).length
  // Day one, no lists: nothing can have happened, so no sample data (design/empty-states.dc.html, "Today panel, first day").
  const firstDay = lists?.length === 0

  const stats = [
    { label: "Ticked today", value: firstDay ? 0 : SAMPLE_TICKED_TODAY, tile: "bg-tile-mint" },
    { label: "Left to do", value: leftToDo ?? "–", tile: "bg-tile-yellow" },
    { label: "Shared lists", value: sharedLists ?? "–", tile: "bg-tile-blue" },
  ]

  return (
    <div className="flex min-h-full flex-col gap-3.5 px-6 py-7">
      <div className="flex items-center justify-between">
        <h2 className="text-xl/normal font-extrabold">Today</h2>
        {!firstDay && <span className="rounded-full bg-tile-lavender px-2.5 py-0.5 text-xs font-bold">Sample data</span>}
      </div>
      <dl className="grid grid-cols-3 gap-2.5">
        {stats.map(({ label, value, tile }) => (
          <div key={label} className={`${tile} flex flex-col-reverse gap-1.5 rounded-2xl p-3.5`}>
            <dt className="text-xs">{label}</dt>
            <dd className="text-2xl/none font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>

      {firstDay ? (
        <EmptyState icon={Bell} tile="bg-tile-lavender" title="No activity yet" frame="dashed" className="mt-1.5">
          When you or your friends add and tick items, it shows up here.
        </EmptyState>
      ) : (
        <>
        <div className="mt-1.5 flex items-center justify-between">
          <h3 className="font-extrabold">Recent activity</h3>
          <button
            type="button"
            onClick={() => comingSoon("Activity")}
            className="cursor-pointer rounded-sm text-xs font-bold text-orange-text outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            See all
          </button>
        </div>
        <ul className="flex flex-col gap-2">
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

        <h3 className="mt-1.5 font-extrabold">People you share with</h3>
        <ul className="flex gap-3.5">
          {SAMPLE_PEOPLE.map((person) => (
            <li key={person.name} className="flex flex-col items-center gap-1 text-xs font-semibold">
              <PersonAvatar {...person} className="size-11 text-[21px]" />
              {person.name}
            </li>
          ))}
        </ul>
        </>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!question.trim()) return
          onAsk(question)
          setQuestion("")
        }}
        className="mt-auto flex flex-col gap-2.5 rounded-2xl bg-tile-lavender p-3.5"
      >
        <label htmlFor="ask-assistant" className="flex items-center gap-2 font-extrabold">
          <Sparkles aria-hidden="true" className="size-4.25" />
          Ask the assistant
        </label>
        <div className="flex gap-2">
          <input
            id="ask-assistant"
            autoComplete="off"
            maxLength={MAX_MESSAGE_LENGTH}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Add milk to Weekly groceries"
            className="h-11 min-w-0 flex-1 rounded-md bg-background px-3.5 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <Button type="submit" size="icon" aria-label="Send" className="size-11 rounded-md">
            <Send aria-hidden="true" className="size-4.25" />
          </Button>
        </div>
      </form>
    </div>
  )
}
