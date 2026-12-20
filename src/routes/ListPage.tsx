import { useRef } from "react"
import { ArrowLeft, Pencil, Trash2, UserPlus } from "lucide-react"
import { Link, useNavigate, useOutletContext, useParams } from "react-router"
import { toast } from "sonner"

import { ProgressBar } from "@/components/ProgressBar"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { AddItemForm } from "@/features/lists/AddItemForm"
import { DeleteDialog } from "@/features/lists/DeleteDialog"
import { ItemRow } from "@/features/lists/ItemRow"
import { listColour } from "@/features/lists/list-colours"
import { ListSkeleton } from "@/features/lists/ListSkeleton"
import { LoadError } from "@/features/lists/LoadError"
import {
  useDeleteItem,
  useDeleteList,
  useList,
  useLists,
  useRenameItem,
  useRenameList,
  useToggleItem,
} from "@/features/lists/queries"
import { RenameDialog } from "@/features/lists/RenameDialog"
import type { LayoutContext } from "@/features/panel/panel-tabs"
import { ApiError } from "@/lib/api"

// White with dark text in both themes: it sits on the colour of the list.
const HEADER_ICON =
  "size-10 rounded-full bg-ink-foreground text-primary-foreground hover:bg-ink-foreground/90 max-md:size-11"

// Design: design/home-o3-list.dc.html
export function ListPage() {
  const { listId = "" } = useParams()
  // The key starts a fresh page for each list, so half-typed text does not move to another list.
  return <OpenList key={listId} listId={listId} />
}

function itemsText(count: number) {
  if (count === 0) return ""
  return count === 1 ? " and its 1 item" : ` and its ${count} items`
}

function OpenList({ listId }: { listId: string }) {
  const { user } = useAuth()
  const { openPanel } = useOutletContext<LayoutContext>()
  const { data: list, isPending, error, refetch } = useList(listId)
  const { data: lists = [], isPending: listsPending } = useLists() // only for the colour of this list
  const toggleItem = useToggleItem(listId)
  const renameItem = useRenameItem(listId)
  const deleteItem = useDeleteItem(listId)
  const renameList = useRenameList(listId)
  const deleteList = useDeleteList(listId)
  const navigate = useNavigate()
  const titleRef = useRef<HTMLHeadingElement>(null)

  if (isPending || listsPending) return <ListSkeleton />
  // 400 is a malformed id in the URL, 404 a list that is gone or not yours, even if an old copy is still cached.
  const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)
  if (!list || notFound) {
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
      <header className={`${colour.surface} group flex flex-col gap-3.5 rounded-card px-6 py-5.5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 ref={titleRef} tabIndex={-1} className="text-[26px]/[1.2] font-extrabold wrap-anywhere outline-none">{list.title}</h1>
            <div className="text-[13px] opacity-85">
              {doneCount} of {list.items.length} done
            </div>
          </div>
          <div className="flex flex-none gap-2">
            {/* Only the owner may do this: the API answers 404 to everyone else (DECISIONS.md D17). */}
            {list.ownerId === user?.id && (
              <>
                <RenameDialog what="list" title={list.title} onSave={renameList.mutateAsync}>
                  <Button aria-label="Rename list" title="Rename" className={`${HEADER_ICON} show-on-hover`}>
                    <Pencil aria-hidden="true" />
                  </Button>
                </RenameDialog>
                <DeleteDialog
                  heading={`Delete ${list.title}?`}
                  text={`This list${itemsText(list.items.length)} will be deleted. This cannot be undone.`}
                  confirmLabel="Delete list"
                  onDelete={async () => {
                    await deleteList.mutateAsync()
                    void navigate("/", { replace: true }) // so Back does not return to the deleted list
                  }}
                >
                  <Button aria-label="Delete list" title="Delete" className={`${HEADER_ICON} show-on-hover`}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </DeleteDialog>
              </>
            )}
            <Button aria-label="Share" title="Share" onClick={() => openPanel("people")} className={HEADER_ICON}>
              <UserPlus aria-hidden="true" />
            </Button>
          </div>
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
            onRename={(title) => renameItem.mutateAsync({ itemId: item.id, title })}
            onDelete={() => deleteItem.mutateAsync(item.id)}
            focusAfterDelete={titleRef}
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
