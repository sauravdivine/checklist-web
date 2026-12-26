import { useEffect, useRef, useState } from "react"
import { ArrowLeft, Check, ListChecks, Pencil, Trash2, UserPlus } from "lucide-react"
import { Link, useLocation, useNavigate, useOutletContext, useParams } from "react-router"
import { toast } from "sonner"

import { EmptyState } from "@/components/EmptyState"
import { PersonAvatar } from "@/components/PersonAvatar"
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
import type { Item, Member } from "@/features/lists/types"
import type { LayoutContext } from "@/features/panel/panel-tabs"
import { ApiError } from "@/lib/api"
import { firstName } from "@/lib/first-name"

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

// "Done by Priya" is the member whose id is doneById. Someone who left the list is not there any more: just "Done".
function doneByText(item: Item, members: Member[], myId: string | undefined) {
  if (item.doneById === myId) return "Done by you"
  const member = members.find((member) => member.id === item.doneById)
  return member ? `Done by ${firstName(member.name)}` : "Done"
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
  const addRef = useRef<HTMLInputElement>(null)
  const [justAdded, setJustAdded] = useState<string | null>(null) // the id of the item added here, until it is shown
  const location = useLocation()

  // "Share one of your lists" on the Shared with me page opens the list with its People tab.
  // Once: openPanel is a new function on every render, and the user must be free to switch tabs afterwards.
  const panelAsked = (location.state as { openPanel?: string } | null)?.openPanel === "people"
  const panelOpened = useRef(false)
  useEffect(() => {
    if (!panelAsked || panelOpened.current) return
    panelOpened.current = true
    openPanel("people")
  }, [panelAsked, openPanel])

  if (isPending || listsPending) return <ListSkeleton />
  // 400 is a malformed id in the URL, 404 a list that is gone or not yours, even if an old copy is still cached.
  const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)
  if (!list || notFound) {
    if (!notFound) return <LoadError message="Could not load this list." onRetry={() => void refetch()} />
    // Design: design/empty-states.dc.html, "List not found"
    return (
      <EmptyState
        icon={ListChecks}
        tile="bg-destructive-soft"
        title="This list isn't here"
        className="min-h-75"
        action={
          <Button asChild className="h-11 rounded-lg bg-ink px-5 font-bold text-ink-foreground hover:bg-ink/90">
            <Link to="/">Back to all lists</Link>
          </Button>
        }
      >
        It may have been deleted, or you no longer have access to it.
      </EmptyState>
    )
  }

  const doneCount = list.items.filter((item) => item.done).length
  const colour = listColour(lists, listId)
  const others = list.members.filter((member) => member.id !== user?.id)
  const empty = list.items.length === 0
  const allDone = !empty && doneCount === list.items.length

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
              {empty ? "No items yet" : `${doneCount} of ${list.items.length} done`}
              {others.length > 0 ? ` · shared with ${others.length}` : " · only you"}
            </div>
          </div>
          <div className="flex flex-none items-center gap-2">
            {others.length > 0 && (
              // Hidden from screen readers: "shared with 3" says it, and the People tab has the names.
              <span className="mr-0.5 inline-flex" title={others.map((member) => member.name).join(", ")}>
                {others.slice(0, 3).map((member) => (
                  <PersonAvatar
                    key={member.id}
                    name={member.name}
                    colour={list.members.indexOf(member) % 4}
                    className="size-7.5 text-sm ring-2 ring-ink-foreground not-first:-ml-2"
                  />
                ))}
              </span>
            )}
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
      {empty && <EmptyList />}
      {allDone && (
        // Design: design/empty-states.dc.html, "A list where everything is ticked"
        <div role="status" className="flex items-center gap-3.5 rounded-3xl bg-tile-mint p-5">
          <span aria-hidden="true" className="inline-flex size-13 flex-none items-center justify-center rounded-full bg-success text-ink-foreground">
            <Check className="size-6" strokeWidth={3} />
          </span>
          <div className="min-w-0">
            <div className="text-[17px] font-extrabold">All done!</div>
            <div className="text-[13px] wrap-anywhere">Every item on {list.title} is ticked.</div>
          </div>
        </div>
      )}
      <ul className="flex flex-col gap-2 empty:hidden">
        {list.items.map((item, i) => (
          <ItemRow
            key={item.id}
            item={item}
            colourIndex={i}
            doneBy={doneByText(item, list.members, user?.id)}
            onRename={(title) => renameItem.mutateAsync({ itemId: item.id, title })}
            onDelete={() => deleteItem.mutateAsync(item.id)}
            focusAfterDelete={titleRef}
            justAdded={item.id === justAdded}
            onRevealed={() => setJustAdded(null)}
            onToggle={() =>
              // Not mutate(..., { onError }): that only runs for the latest click, so quick clicks lose errors.
              toggleItem
                .mutateAsync({ itemId: item.id, done: !item.done })
                .catch(() => toast.error("Could not save the change. Please try again.", { id: "toggle-failed" }))
            }
          />
        ))}
      </ul>
      {allDone && (
        <button
          type="button"
          onClick={() => addRef.current?.focus()}
          className="cursor-pointer self-start rounded-sm font-bold text-orange-text outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Add more items
        </button>
      )}
      {/* Stays at the bottom of the screen while a long list scrolls under it (D73). The negative margin takes the
          place of the page's bottom padding, so a short list looks the same as before. From 1280px <main> itself
          scrolls, and a sticky box stops at the scroller's padding, so -bottom pulls it down onto the edge. */}
      <div className="add-bar sticky bottom-0 z-10 xl:-bottom-6 2xl:-bottom-7 -mb-5 bg-background pt-3 pb-5 before:pointer-events-none before:absolute before:inset-x-0 before:-top-4 before:h-4 before:bg-linear-to-t before:from-background md:-mb-6 md:pb-6 2xl:-mb-7 2xl:pb-7">
        <AddItemForm listId={listId} inputRef={addRef} autoFocus={empty} onAdded={(item) => setJustAdded(item.id)} />
      </div>
    </div>
  )
}

// A list with no items. Design: design/empty-list.dc.html (the assistant's offer to fill it is in the Assistant tab).
function EmptyList() {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed p-6 text-center">
      <div aria-hidden="true" className="flex flex-col gap-2 opacity-90">
        {[140, 110, 126].map((width) => (
          <div key={width} className="flex w-55 items-center gap-2.5 rounded-md bg-muted px-3 py-2">
            <span className="size-4.5 rounded-full border-2 border-muted-foreground opacity-60" />
            <span className="block h-1.75 rounded-full bg-muted-foreground opacity-25" style={{ width }} />
          </div>
        ))}
      </div>
      <h2 className="mt-2 text-lg font-extrabold">This list is empty</h2>
      <p className="max-w-90 text-muted-foreground">Add the first thing to do below. Press Enter after each one to keep going.</p>
    </div>
  )
}
