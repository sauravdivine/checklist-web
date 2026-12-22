import { useState, type Ref, type SubmitEvent } from "react"
import { toast } from "sonner"

import { FormBanner } from "@/components/FormBanner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCreateInvite } from "@/features/share/queries"
import { ApiError } from "@/lib/api"

export type NewLink = { email: string; link: string }

type InviteFormProps = {
  listId: string
  onLinkCreated: (created: NewLink) => void // the email has no account: show the link once
  inputRef?: Ref<HTMLInputElement> // the Share button of "Only you are on this list" focuses it
}

// Design: design/Colorful.dc.html, Share tab: the email field and Invite.
export function InviteForm({ listId, onLinkCreated, inputRef }: InviteFormProps) {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)

  const createInvite = useCreateInvite(listId)
  const pending = createInvite.isPending

  // `sent` is kept, because the field is emptied before the toast or the link tile needs the email.
  // The backend lowercases emails, but the message shows what the user typed.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const sent = email.trim()
    if (!sent || pending) return
    setError(null)
    createInvite.mutate(sent, {
      onSuccess: ({ link }) => {
        setEmail("")
        if (link) onLinkCreated({ email: sent, link })
        else toast.success(`Invite sent to ${sent}.`)
      },
      // The field keeps its text, so a typo can be fixed and sent again.
      onError: (err) => {
        // Both 409s: the message tells them apart ("Already a member" or "Already exists").
        if (err instanceof ApiError && err.status === 409)
          setError(err.message === "Already a member" ? `${sent} already has access to this list.` : `${sent} is already invited.`)
        else if (err instanceof ApiError && err.status === 400) setError("Please enter a valid email.")
        else setError("Could not send the invite. Please try again.")
      },
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {error && <FormBanner tone="error">{error}</FormBanner>}
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          type="email"
          aria-label="Email to invite"
          aria-describedby="invite-hint"
          placeholder="Add people by email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          readOnly={pending}
          maxLength={254}
          autoComplete="off"
          required
          className="h-12 rounded-lg bg-background px-4.5 dark:bg-background"
        />
        <Button type="submit" disabled={pending} className="h-11 rounded-lg px-5 font-bold">
          {pending ? "Inviting..." : "Invite"}
        </Button>
      </div>
      <p id="invite-hint" className="text-xs text-muted-foreground">
        They see the list after they accept. No account yet? You get a link to send them.
      </p>
    </form>
  )
}
