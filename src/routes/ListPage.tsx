import { ArrowLeft, UserPlus } from "lucide-react"
import { Link, useOutletContext, useParams } from "react-router"
import { toast } from "sonner"

import { ProgressBar } from "@/components/ProgressBar"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { AddItemForm } from "@/features/lists/AddItemForm"
import { ItemRow } from "@/features/lists/ItemRow"
import { listColour } from "@/features/lists/list-colours"
import { ListSkeleton } from "@/features/lists/ListSkeleton"
import { LoadError } from "@/features/lists/LoadError"
import { useList, useLists, useToggleItem } from "@/features/lists/queries"
import type { LayoutContext } from "@/features/panel/panel-tabs"
import { ApiError } from "@/lib/api"

// Design: design/home-o3-list.dc.html
export function ListPage() {
  const { listId = "" } = useParams()
  // The key starts a fresh page for each list, so half-typed text does not move to another list.
  return <OpenList key={listId} listId={listId} />
}

function OpenList({ listId }: { listId: string }) {
  const { user } = useAuth()
  const { openPanel } = useOutletContext<LayoutContext>()
  const { data: list, isPending, error, refetch } = useList(listId)
  const { data: lists = [], isPending: listsPending } = useLists() // only for the colour of this list
  const toggleItem = useToggleItem(listId)

  if (isPending || listsPending) return <ListSkeleton />
  if (!list) {
    // 400 is a malformed id in the URL, 404 a list that is gone or not yours.
    const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)
    if (!notFound) return <LoadError message="Could not load this list." onRetry={() => void refetch()} />
    return (
      <p className="text-muted-foreground">
        This list does not exist, or you do not have access to it.{" "}
        <Link to="/" className="font-bold text-orange-text hover:underline">
          Go to your lists
        </Link>
      </p>
    )
  }

  const doneCount = list.items.filter((item) => item.done).length
  const colour = listColour(lists, listId)

  return (
    <div className="flex flex-col gap-4.5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] font-semibold">
        <Link
          to="/"
          className="inline-flex flex-none items-center gap-1 rounded-sm text-muted-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          All lists
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">
          /
        </span>
        <span aria-current="page" className="truncate">
          {list.title}
        </span>
      </nav>
      <header className={`${colour.surface} flex flex-col gap-3.5 rounded-card px-6 py-5.5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[26px]/[1.2] font-extrabold wrap-anywhere">{list.title}</h1>
            <div className="text-[13px] opacity-85">
              {doneCount} of {list.items.length} done
            </div>
          </div>
          {/* White with dark text in both themes: it sits on the colour of the list. */}
          <Button
            onClick={() => openPanel("people")}
            className="h-10 bg-ink-foreground px-4 font-bold text-primary-foreground hover:bg-ink-foreground/90 max-md:h-11"
          >
            <UserPlus aria-hidden="true" />
            Share
          </Button>
        </div>
        <ProgressBar
          done={doneCount}
          total={list.items.length}
          fill={colour.fill}
          track={colour.track}
          className="h-2"
        />
      </header>
      {list.items.length === 0 && (
        <p className="text-muted-foreground">Nothing here yet. Add your first item below.</p>
      )}
      <ul className="flex flex-col gap-2 empty:hidden">
        {list.items.map((item, i) => (
          <ItemRow
            key={item.id}
            item={item}
            colourIndex={i}
            doneByYou={item.doneById === user?.id}
            onToggle={() =>
              // Not mutate(..., { onError }): that only runs for the latest click, so quick clicks lose errors.
              toggleItem
                .mutateAsync({ itemId: item.id, done: !item.done })
                .catch(() => toast.error("Could not save the change. Please try again.", { id: "toggle-failed" }))
            }
          />
        ))}
      </ul>
      <AddItemForm listId={listId} />
    </div>
  )
}
