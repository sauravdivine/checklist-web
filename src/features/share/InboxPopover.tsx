import { useState, type ReactNode } from "react"
import { Inbox } from "lucide-react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { EmptyState } from "@/components/EmptyState"
import { PersonAvatar } from "@/components/PersonAvatar"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useAcceptInvite, useDeclineInvite, useInbox } from "@/features/share/inbox-queries"
import type { InboxInvite } from "@/features/share/types"
import { ApiError } from "@/lib/api"
import { formatDay } from "@/lib/format-day"

const ROW_COLOURS = ["bg-tile-lavender", "bg-tile-blue", "bg-tile-mint", "bg-tile-yellow"]

// The same person gets the same avatar colour in every row: computed from their id, not from the row.
const colourOf = (id: string) => [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4

type InboxPopoverProps = {
  children: ReactNode // the button that opens it: the bell, or Inbox in the side menu
  side?: "bottom" | "right"
  align?: "start" | "end"
  onNavigate?: () => void // the phone menu closes itself with this
}

// Invites sent to me, with Accept and Decline. Not in the design: the rows copy the Activity rows of
// design/Colorful.dc.html (DECISIONS.md D62). Live updates come with step 6; until then the inbox
// is fetched on load and when the tab gets the focus again.
export function InboxPopover({ children, side = "bottom", align = "end", onNavigate }: InboxPopoverProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={8}
        aria-label="Inbox"
        className="w-90 max-w-[calc(100vw-2rem)] gap-3 rounded-3xl p-4 shadow-dialog"
      >
        <InboxList
          onOpenList={() => {
            setOpen(false)
            onNavigate?.()
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

function InboxList({ onOpenList }: { onOpenList: () => void }) {
  const { data: invites, isPending, isError, refetch } = useInbox()
  const acceptInvite = useAcceptInvite()
  const declineInvite = useDeclineInvite()
  const navigate = useNavigate()
  const [busyId, setBusyId] = useState<string | null>(null) // the row whose button was pressed

  async function accept(invite: InboxInvite) {
    setBusyId(invite.id)
    try {
      const { listId } = await acceptInvite.mutateAsync(invite.id)
      toast.success(`You joined ${invite.list.title}.`)
      onOpenList()
      void navigate(`/lists/${listId}`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Already a member (accepted in another tab, for example): the list is there, so open it.
        onOpenList()
        void navigate(`/lists/${invite.list.id}`)
      } else if (error instanceof ApiError && error.status === 404) {
        toast.error("This invite is no longer valid.") // cancelled by the owner, or the list was deleted
      } else {
        toast.error("Could not accept the invite. Please try again.")
      }
    } finally {
      setBusyId(null)
    }
  }

  async function decline(invite: InboxInvite) {
    setBusyId(invite.id)
    try {
      await declineInvite.mutateAsync(invite.id)
    } catch (error) {
      // 404: it is gone anyway, which is what Decline wanted.
      if (!(error instanceof ApiError && error.status === 404)) {
        toast.error("Could not decline the invite. Please try again.")
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-extrabold">Inbox</h2>
        {invites && <span className="text-xs text-muted-foreground">{invites.length} new</span>}
      </div>
      {isPending && <p className="text-muted-foreground">Loading...</p>}
      {isError && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground">Could not load your invites.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}
      {invites?.length === 0 && (
        // Design: design/empty-states.dc.html, "Inbox, all caught up"
        <EmptyState icon={Inbox} tile="bg-tile-yellow" title="You're all caught up" className="py-6">
          New shares and changes to your lists show up here.
        </EmptyState>
      )}
      {invites && invites.length > 0 && (
        <ul className="flex max-h-[60vh] flex-col gap-2.5 overflow-y-auto [scrollbar-width:thin]">
          {invites.map((invite, i) => (
            <li key={invite.id} className={`${ROW_COLOURS[i % ROW_COLOURS.length]} flex gap-3 rounded-2xl p-3.5`}>
              <PersonAvatar name={invite.invitedBy.name} colour={colourOf(invite.invitedBy.id)} className="size-9 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <div>
                  <div className="font-semibold wrap-anywhere">
                    <b className="font-extrabold">{invite.invitedBy.name}</b> invited you to{" "}
                    <b className="font-extrabold">{invite.list.title}</b>
                  </div>
                  <div className="text-xs text-muted-foreground">{formatDay(invite.createdAt)}</div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busyId !== null}
                    aria-label={`Accept the invite to ${invite.list.title}`}
                    onClick={() => void accept(invite)}
                  >
                    {busyId === invite.id && acceptInvite.isPending ? "Joining..." : "Accept"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId !== null}
                    aria-label={`Decline the invite to ${invite.list.title}`}
                    onClick={() => void decline(invite)}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
