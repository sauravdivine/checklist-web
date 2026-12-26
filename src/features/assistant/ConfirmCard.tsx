import { useEffect, useRef, type ReactNode } from "react"
import { Check, CircleAlert, Trash2 } from "lucide-react"

import { PersonAvatar } from "@/components/PersonAvatar"
import { Button } from "@/components/ui/button"
import type { ActionState, PendingAction } from "@/features/assistant/types"
import { CopyLinkField } from "@/features/share/CopyLinkField"

type ConfirmCardProps = {
  action: PendingAction
  state: ActionState | undefined // undefined: waiting for a click
  onConfirm: () => void
  onCancel: () => void
}

// A share or delete the assistant proposed. Nothing happens until Confirm is clicked.
// Design: the share card of design/colorful-assistant-states.dc.html. Not in the design (DECISIONS.md D69): the
// delete card (the same card on the light red tile) and the line that replaces the buttons after a click.
// Everything shown comes from the action's fields, which the server sends, never from the model's reply. A model
// that got the email wrong cannot make the card show a different one.
export function ConfirmCard({ action, state, onConfirm, onCancel }: ConfirmCardProps) {
  const share = action.type === "share_list"
  const heading = action.type === "delete_item" ? `Delete ${action.itemTitle}?` : `${share ? "Share" : "Delete"} ${action.listTitle}?`
  const doing = state?.status === "working" ? state.doing : null
  const final = state && !doing

  // The clicked button goes away with the result. Move the focus to the result, so a keyboard user is not dropped
  // at the top of the page. Only in the card that was clicked: the same card may be drawn again elsewhere.
  const clicked = useRef(false)
  const resultRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (final && clicked.current) resultRef.current?.focus()
  }, [final])

  function click(decide: () => void) {
    clicked.current = true
    decide()
  }

  return (
    <section
      aria-label={heading}
      className={`flex flex-col gap-3 rounded-3xl p-4 ${share ? "bg-tile-yellow" : "bg-destructive-soft"}`}
    >
      <div className="font-extrabold wrap-anywhere">{heading}</div>

      <div className="flex items-center gap-2.5 rounded-lg bg-background/60 px-3 py-2.5">
        {action.type === "share_list" ? (
          <PersonAvatar name={action.email} colour={1} className="size-8 text-[15px]" />
        ) : (
          <span aria-hidden="true" className="inline-flex size-8 flex-none items-center justify-center rounded-full bg-background">
            <Trash2 className="size-4 text-destructive-text" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-bold wrap-anywhere">{action.type === "share_list" ? <Email email={action.email} /> : subject(action)}</div>
          <div className="text-xs">{detail(action)}</div>
        </div>
      </div>

      {final ? (
        <div ref={resultRef} tabIndex={-1} role="status" className="flex flex-col gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {state.status !== "working" && <Result action={action} state={state} />}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            variant={share ? "default" : "destructive"}
            disabled={!!state}
            onClick={() => click(onConfirm)}
            className={`h-10 rounded-md px-4.5 ${share ? "bg-ink text-ink-foreground hover:bg-ink/90" : ""}`}
          >
            {doing === "confirm" ? (share ? "Sharing..." : "Deleting...") : share ? "Confirm share" : "Delete"}
          </Button>
          <Button variant="outline" disabled={!!state} onClick={() => click(onCancel)} className="h-10 rounded-md bg-transparent px-4.5">
            {doing === "cancel" ? "Cancelling..." : "Cancel"}
          </Button>
        </div>
      )}
    </section>
  )
}

function subject(action: PendingAction) {
  if (action.type === "share_list") return action.email
  if (action.type === "delete_item") return action.itemTitle
  return action.listTitle
}

// The design says "Sees the list when she signs up", which fits only an email with no account. The card cannot
// know which it is, so the text fits both.
function detail(action: PendingAction) {
  if (action.type === "share_list") return "Can tick items once they accept the invite."
  if (action.type === "delete_item") return `From ${action.listTitle}. This cannot be undone.`
  return "The list and all its items, for everyone in it. This cannot be undone."
}

function Result({ action, state }: { action: PendingAction; state: Exclude<ActionState, { status: "working" }> }) {
  if (state.status === "cancelled") return <Line>Cancelled. Nothing was changed.</Line>
  if (state.status === "expired") return <Line failed>This request has expired. Ask again if you still want it.</Line>
  if (state.status === "failed") return <Line failed>Could not do it: {state.reason}</Line>
  if (action.type !== "share_list") return <Line done>Deleted {subject(action)}.</Line>
  if (!state.link) return (
      <Line done>
        Invite sent. <Email email={action.email} /> sees the list after accepting it.
      </Line>
    )
  return (
    <>
      <Line done>
        Invite made. <Email email={action.email} /> has no account yet: send them this link. It works once, for 7 days. You can only see
        it now.
      </Line>
      <CopyLinkField email={action.email} link={state.link} />
    </>
  )
}

function Line({ done, failed, children }: { done?: boolean; failed?: boolean; children: ReactNode }) {
  const Icon = failed ? CircleAlert : Check
  return (
    <p className="flex items-start gap-2 text-[13px] wrap-anywhere">
      {(done || failed) && <Icon aria-hidden="true" strokeWidth={done ? 3 : 2} className="mt-0.5 size-3.5 flex-none" />}
      <span>{children}</span>
    </p>
  )
}

// An email has no spaces, so the browser breaks it where it can: after a "-", or anywhere at all ("example.co" and
// then "m" alone). Two inline-block pieces, the name and the "@domain", each stay on one line when they fit, so the
// break comes before the "@". A piece wider than the line still wraps inside, so nothing spills out of the card.
// The text is unchanged: selecting and copying it gives the plain email.
function Email({ email }: { email: string }) {
  const at = email.lastIndexOf("@")
  if (at <= 0) return email
  return (
    <>
      <span className="inline-block max-w-full">{email.slice(0, at)}</span>
      <span className="inline-block max-w-full">{email.slice(at)}</span>
    </>
  )
}
