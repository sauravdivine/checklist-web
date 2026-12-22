import { useRef, useState, type ReactNode } from "react"
import { Copy, LogOut, UserPlus, Users, UserX, X } from "lucide-react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { EmptyState } from "@/components/EmptyState"
import { PersonAvatar } from "@/components/PersonAvatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/features/auth/auth-context"
import { DeleteDialog } from "@/features/lists/DeleteDialog"
import { useList } from "@/features/lists/queries"
import type { Member } from "@/features/lists/types"
import { InviteForm, type NewLink } from "@/features/share/InviteForm"
import { useCancelInvite, useInvites, useLeaveList, useRemoveMember } from "@/features/share/queries"
import { firstName } from "@/lib/first-name"

// The colour of a row behind each person, after "You" (design: lavender, blue, then yellow for pending).
const ROW_COLOURS = ["bg-tile-lavender", "bg-tile-blue", "bg-tile-mint"]

const ROW_ICON =
  "relative inline-flex size-9 flex-none cursor-pointer items-center justify-center rounded-full outline-none after:absolute after:-inset-1 hover:bg-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-50"

// The People tab next to an open list. Design: design/Colorful.dc.html, Share tab, and the remove dialog in
// design/colorful-states.dc.html. Not in the design: the one-time link, cancel, leave (DECISIONS.md D60).
export function PeoplePanel({ listId }: { listId: string }) {
  const { user } = useAuth()
  const { data: list } = useList(listId) // already in the cache: the list page loaded it
  const isOwner = list?.ownerId === user?.id
  const { data: invites = [] } = useInvites(listId, isOwner)
  const cancelInvite = useCancelInvite(listId)
  const removeMember = useRemoveMember(listId)
  const leaveList = useLeaveList(listId)
  const navigate = useNavigate()
  const [newLink, setNewLink] = useState<NewLink | null>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  if (!list || !user) return null

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-extrabold wrap-anywhere">{isOwner ? `Share ${list.title}` : "People"}</h2>
      {isOwner && <InviteForm listId={listId} onLinkCreated={setNewLink} inputRef={emailRef} />}
      {newLink && <OneTimeLink {...newLink} onClose={() => setNewLink(null)} />}

      <h3 className="mt-1.5 text-xs font-bold tracking-[.04em] text-muted-foreground uppercase">People with access</h3>
      <ul className="flex flex-col gap-3">
        {list.members.map((member, i) => {
          const you = member.id === user.id
          return (
            <PersonRow
              key={member.id}
              avatar={member.name}
              colour={i}
              name={you ? "You" : member.name}
              sub={member.role === "owner" ? member.email : "Can tick items"}
              badge={member.role === "owner" ? "Owner" : "Member"}
              surface={you ? "bg-muted" : ROW_COLOURS[(i + 2) % ROW_COLOURS.length]}
            >
              {isOwner && !you && <RemoveButton member={member} onRemove={() => removeMember.mutateAsync(member.id)} />}
            </PersonRow>
          )
        })}
        {invites.map((invite, i) => (
          <PersonRow
            key={invite.id}
            avatar={invite.email}
            colour={list.members.length + i}
            name={invite.email}
            sub="Invited, waiting for an answer"
            badge="Pending"
            surface="bg-tile-yellow"
          >
            <button
              type="button"
              aria-label={`Cancel the invite for ${invite.email}`}
              title="Cancel invite"
              disabled={cancelInvite.isPending}
              onClick={() =>
                cancelInvite
                  .mutateAsync(invite.id)
                  .catch(() => toast.error("Could not cancel the invite. Please try again."))
              }
              className={ROW_ICON}
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </PersonRow>
        ))}
      </ul>

      {isOwner && list.members.length === 1 && invites.length === 0 && (
        // Design: design/empty-states.dc.html, "People tab, only you"
        <EmptyState
          icon={Users}
          tile="bg-tile-blue"
          title="Only you are on this list"
          className="py-6"
          action={
            <Button variant="outline" className="h-11 rounded-lg px-4.5 font-bold" onClick={() => emailRef.current?.focus()}>
              <UserPlus aria-hidden="true" />
              Share
            </Button>
          }
        >
          Share it to plan and tick things together.
        </EmptyState>
      )}

      {!isOwner && (
        <DeleteDialog
          heading={`Leave ${list.title}?`}
          text="You will no longer see this list. The owner can invite you again."
          confirmLabel="Leave list"
          pendingLabel="Leaving..."
          failedText="Could not leave the list. Please try again."
          icon={LogOut}
          onDelete={async () => {
            await leaveList.mutateAsync(user.id)
            void navigate("/", { replace: true }) // like after deleting: Back must not return to the list
          }}
        >
          <Button variant="outline" size="sm" className="mt-2 self-start">
            <LogOut aria-hidden="true" />
            Leave list
          </Button>
        </DeleteDialog>
      )}
    </div>
  )
}

type PersonRowProps = {
  avatar: string
  colour: number
  name: string
  sub: string
  badge: string
  surface: string
  children?: ReactNode // an action at the end
}

function PersonRow({ avatar, colour, name, sub, badge, surface, children }: PersonRowProps) {
  return (
    <li className={`${surface} flex items-center gap-3 rounded-xl px-3.5 py-2.5`}>
      <PersonAvatar name={avatar} colour={colour % 4} className="size-8" />
      <div className="min-w-0 flex-1">
        <div className="font-bold wrap-anywhere">{name}</div>
        <div className="text-xs text-muted-foreground wrap-anywhere">{sub}</div>
      </div>
      <span className="flex-none rounded-full bg-background px-2.5 py-0.75 text-xs font-bold">{badge}</span>
      {children}
    </li>
  )
}

function RemoveButton({ member, onRemove }: { member: Member; onRemove: () => Promise<unknown> }) {
  return (
    <DeleteDialog
      heading={`Remove ${member.name}?`}
      text={`${firstName(member.name)} will no longer see this list or get notifications when items change.`}
      confirmLabel="Remove"
      pendingLabel="Removing..."
      failedText="Could not remove them. Please try again."
      icon={UserX}
      onDelete={onRemove}
    >
      <button type="button" aria-label={`Remove ${member.name}`} title="Remove" className={ROW_ICON}>
        <UserX aria-hidden="true" className="size-4" />
      </button>
    </DeleteDialog>
  )
}

// The backend keeps only a hash of the link, so this is the only time it can be shown.
function OneTimeLink({ email, link, onClose }: NewLink & { onClose: () => void }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      toast.error("Could not copy. Select the link and copy it yourself.")
    }
  }

  return (
    <section aria-label="Invite link" className="flex flex-col gap-2.5 rounded-xl bg-tile-yellow p-3.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-bold wrap-anywhere">{email} has no account yet</div>
          <p className="text-xs text-muted-foreground">
            Send them this link. It works once, for 7 days. You can only see it now.
          </p>
        </div>
        <button type="button" aria-label="Close the invite link" onClick={onClose} className={ROW_ICON}>
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          aria-label={`Invite link for ${email}`}
          value={link}
          onFocus={(event) => event.target.select()}
          className="h-10 bg-background dark:bg-background"
        />
        <Button variant="outline" size="sm" onClick={() => void copy()} className="h-10">
          <Copy aria-hidden="true" />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </section>
  )
}
