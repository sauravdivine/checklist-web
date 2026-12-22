import { Link2, UserPlus } from "lucide-react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { sharedWithMe } from "@/features/lists/filter-lists"
import { listColour } from "@/features/lists/list-colours"
import { ListRow } from "@/features/lists/ListRow"
import { LoadError } from "@/features/lists/LoadError"
import { useLists } from "@/features/lists/queries"

// /shared: lists other people shared with me. Design: design/empty-shared.dc.html (only the empty page is
// designed; with lists it shows the same rows as home, DECISIONS.md D64).
export function SharedPage() {
  const { user } = useAuth()
  const { data: lists, isPending, refetch } = useLists() // the same cache as home: no extra request
  const shared = sharedWithMe(lists ?? [], user?.id)

  return (
    <>
      <header>
        <h1 className="text-[26px]/[1.2] font-extrabold">Shared with me</h1>
        <p className="text-muted-foreground">Lists other people have shared with you.</p>
      </header>
      {isPending ? (
        <div role="status" aria-label="Loading your lists" className="flex animate-pulse flex-col gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-13 rounded-xl bg-muted" />
          ))}
        </div>
      ) : !lists ? (
        <LoadError message="Could not load your lists." onRetry={() => void refetch()} />
      ) : shared.length === 0 ? (
        <NothingShared email={user?.email ?? ""} ownListId={lists.find((list) => list.ownerId === user?.id)?.id} />
      ) : (
        <ul aria-label="Lists shared with me" className="flex flex-col gap-1.5">
          {shared.map((list) => (
            <li key={list.id}>
              <ListRow list={list} colour={listColour(lists, list.id)} myId={user?.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// `ownListId`: my newest list, opened with its People tab. Without one there is nothing to share, so no button.
function NothingShared({ email, ownListId }: { email: string; ownListId: string | undefined }) {
  const navigate = useNavigate()

  return (
    <section className="flex flex-col items-center gap-3.5 rounded-4xl bg-muted px-8 py-14 text-center">
      <SharedArt />
      <h2 className="mt-1.5 text-[22px]/[1.25] font-extrabold text-balance">Nothing shared with you yet</h2>
      <p className="max-w-110 text-[15px] text-pretty text-muted-foreground">
        When someone shares a list with <strong className="font-bold text-foreground wrap-anywhere">{email}</strong>,
        it shows up here. You also get a note in your Inbox.
      </p>
      {ownListId && (
        <Button
          variant="outline"
          className="mt-1.5 h-11 rounded-lg px-4.5 font-bold"
          onClick={() => void navigate(`/lists/${ownListId}`, { state: { openPanel: "people" } })}
        >
          <UserPlus aria-hidden="true" />
          Share one of your lists
        </Button>
      )}
    </section>
  )
}

const LINE = "block h-1.75 rounded-full bg-foreground opacity-75"
const BOX = "size-3 rounded-[4px] border-2 border-foreground opacity-75"

// Decoration only: a list card with two people and a link.
function SharedArt() {
  return (
    <div aria-hidden="true" className="relative h-40 w-62.5">
      <div className="absolute top-10 left-14 z-1 flex h-25 w-40 -rotate-3 flex-col gap-2.25 rounded-2xl bg-tile-mint p-3.5 shadow-card-hover">
        {[80, 58, 70].map((width) => (
          <div key={width} className="flex items-center gap-2">
            <span className={BOX} />
            <span className={LINE} style={{ width }} />
          </div>
        ))}
      </div>
      <span className="absolute top-4 left-7.5 z-3 inline-flex size-15 items-center justify-center rounded-full border-4 border-background bg-avatar-2 text-[25px] font-bold text-ink-foreground">
        P
      </span>
      <span className="absolute top-24 left-44 z-3 inline-flex size-13.5 items-center justify-center rounded-full border-4 border-background bg-avatar-3 text-[22px] font-bold text-ink-foreground">
        R
      </span>
      <span className="absolute top-5.5 left-46.5 z-3 inline-flex size-10 items-center justify-center rounded-full bg-tile-lavender">
        <Link2 className="size-4.5" />
      </span>
    </div>
  )
}
