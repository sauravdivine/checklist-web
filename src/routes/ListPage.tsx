import { UserPlus } from "lucide-react"
import { Link, useOutletContext, useParams } from "react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { AddItemForm } from "@/features/lists/AddItemForm"
import { ItemRow } from "@/features/lists/ItemRow"
import { ListSkeleton } from "@/features/lists/ListSkeleton"
import { LoadError } from "@/features/lists/LoadError"
import { useList, useToggleItem } from "@/features/lists/queries"
import type { HomeContext } from "@/features/panel/panel-tabs"
import { ApiError } from "@/lib/api"

export function ListPage() {
  const { listId = "" } = useParams()
  // The key starts a fresh page for each list, so half-typed text does not move to another list.
  return <OpenList key={listId} listId={listId} />
}

function OpenList({ listId }: { listId: string }) {
  const { user } = useAuth()
  const { openPanel } = useOutletContext<HomeContext>()
  const { data: list, isPending, error, refetch } = useList(listId)
  const toggleItem = useToggleItem(listId)

  if (isPending) return <ListSkeleton />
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

  return (
    <section aria-labelledby="list-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="list-title" className="text-xl font-extrabold wrap-anywhere">
            {list.title}
          </h2>
          <div className="text-[13px] text-muted-foreground">
            {doneCount} of {list.items.length} done
          </div>
        </div>
        <Button variant="outline" onClick={() => openPanel("share")}>
          <UserPlus aria-hidden="true" />
          Share
        </Button>
      </div>
      {list.items.length === 0 && (
        <p className="text-muted-foreground">Nothing here yet. Add your first item below.</p>
      )}
      <ul className="flex flex-col gap-3 empty:hidden">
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
    </section>
  )
}
