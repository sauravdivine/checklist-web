import { Check, Plus, Sparkles } from "lucide-react"
import { useNavigate, useOutletContext } from "react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useCreateList } from "@/features/lists/queries"
import type { LayoutContext } from "@/features/panel/panel-tabs"

// The starter lists: one click makes a list with that name and opens it.
const STARTERS = [
  { title: "Trip packing", dot: "bg-brand-blue" },
  { title: "Weekly groceries", dot: "bg-tile-yellow" },
  { title: "Party plan", dot: "bg-primary" },
  { title: "Moving house", dot: "bg-tile-mint" },
]

const STEPS = [
  { title: "Make a list", text: "Add the things to do, one per line.", tile: "bg-tile-blue" },
  { title: "Share it", text: "Invite people by email.", tile: "bg-tile-lavender" },
  { title: "Tick together", text: "Everyone sees changes live.", tile: "bg-tile-mint" },
]

// Home for an account with no lists. Design: design/empty-home.dc.html
export function EmptyHome() {
  const { openAssistant } = useOutletContext<LayoutContext>()
  const createList = useCreateList()
  const navigate = useNavigate()

  function start(title: string) {
    if (createList.isPending) return
    createList.mutate(title, {
      onSuccess: (list) => void navigate(`/lists/${list.id}`),
      onError: () => toast.error("Could not create the list. Please try again."),
    })
  }

  return (
    <>
      <section className="flex flex-col items-center gap-3.5 rounded-4xl bg-muted px-8 py-11 text-center max-sm:px-5">
        <ListsArt />
        <h2 className="mt-1.5 text-[22px]/[1.25] font-extrabold text-balance">You have no lists yet</h2>
        <p className="max-w-110 text-[15px] text-pretty text-muted-foreground">
          Make a list for anything you want to keep track of, then share it with the people doing it with you.
        </p>
        <div className="mt-1.5 flex flex-wrap justify-center gap-2.5">
          <NewListDialog>
            <Button className="h-11 rounded-lg bg-ink px-5 font-bold text-ink-foreground hover:bg-ink/90">
              <Plus aria-hidden="true" />
              New list
            </Button>
          </NewListDialog>
          <Button
            onClick={openAssistant}
            className="h-12 rounded-full bg-tile-lavender px-5 font-bold text-foreground hover:bg-tile-lavender/80"
          >
            <Sparkles aria-hidden="true" />
            Ask the assistant to make one
          </Button>
        </div>
        <div className="mt-4.5 flex flex-col items-center gap-2.5">
          <h3 id="starters" className="text-[13px] font-bold text-muted-foreground">
            Or start from one of these
          </h3>
          <ul aria-labelledby="starters" className="flex flex-wrap justify-center gap-2">
            {STARTERS.map(({ title, dot }) => (
              <li key={title}>
                <button
                  type="button"
                  disabled={createList.isPending}
                  onClick={() => start(title)}
                  className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-full border bg-background px-3.5 text-[13px] font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-60"
                >
                  <span aria-hidden="true" className={`${dot} size-3 rounded-[4px]`} />
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ol aria-label="How it works" className="grid gap-3.5 sm:grid-cols-3">
        {STEPS.map(({ title, text, tile }, i) => (
          <li key={title} className={`${tile} flex min-w-0 items-start gap-3 rounded-[20px] p-4`}>
            <span aria-hidden="true" className="inline-flex size-7.5 flex-none items-center justify-center rounded-[10px] bg-background font-extrabold">
              {i + 1}
            </span>
            <div>
              <div className="font-bold">{title}</div>
              <div className="text-[13px] text-muted-foreground">{text}</div>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

const LINE = "block h-1.75 rounded-full opacity-75"
const BOX = "size-3 rounded-[4px] border-2 opacity-75"

function ArtCard({ className, lines, light }: { className: string; lines: number[]; light?: boolean }) {
  return (
    <div className={`absolute flex flex-col gap-2.25 rounded-2xl p-3.5 shadow-card-hover ${className}`}>
      {lines.map((width) => (
        <div key={width} className="flex items-center gap-2">
          <span className={`${BOX} ${light ? "border-ink-foreground" : "border-foreground"}`} />
          <span className={`${LINE} ${light ? "bg-ink-foreground" : "bg-foreground"}`} style={{ width }} />
        </div>
      ))}
    </div>
  )
}

// Decoration only: three list cards and a tick.
function ListsArt() {
  return (
    <div aria-hidden="true" className="relative h-40 w-62.5">
      <ArtCard className="top-8.5 left-2.5 z-1 h-23 w-37.5 -rotate-8 bg-tile-yellow" lines={[70, 52]} />
      <ArtCard className="top-4 left-23 z-2 h-23 w-37.5 rotate-6 bg-tile-purple" lines={[60, 76]} />
      <ArtCard className="top-11.5 left-12 z-3 h-26 w-42.5 -rotate-1 bg-brand-blue" lines={[84, 60, 72]} light />
      <span className="absolute top-2 left-47.5 z-5 inline-flex size-11.5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card-hover">
        <Check className="size-5" strokeWidth={3} />
      </span>
    </div>
  )
}
