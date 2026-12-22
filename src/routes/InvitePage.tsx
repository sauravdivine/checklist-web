import { useEffect, useState, type ReactNode } from "react"
import { LinkIcon, UserPlus, UserX } from "lucide-react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import { Splash } from "@/components/Splash"
import { Button } from "@/components/ui/button"
import { FormBanner } from "@/components/FormBanner"
import { useAuth } from "@/features/auth/auth-context"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { useAcceptInviteLink, useDeclineInviteLink, useInvitePreview } from "@/features/share/invite-link-queries"
import { clearPendingInvite, readPendingInvite } from "@/features/share/pending-invite"
import { ApiError } from "@/lib/api"

// /invite: the invite link page, after InviteLinkRedirect took the token out of the address.
// Signed in only (ProtectedRoute). Not in the design: the sign in layout and the icon square of the dialogs (D63).
export function InvitePage() {
  // Read once: after Accept or Decline the token is cleared, and the page must not jump to "does not work".
  const [token] = useState(readPendingInvite)
  if (!token) return <LinkNotValid />
  return <InviteWithToken token={token} />
}

function InviteWithToken({ token }: { token: string }) {
  const { logout } = useAuth()
  const preview = useInvitePreview(token)
  const acceptLink = useAcceptInviteLink()
  const declineLink = useDeclineInviteLink()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const [gone, setGone] = useState(false) // accept or decline said 404 after the preview worked

  const notFound = gone || (preview.error instanceof ApiError && preview.error.status === 404)

  // A dead link is dead for good: forget it, so the next sign in does not come back here.
  useEffect(() => {
    if (notFound) clearPendingInvite()
  }, [notFound])

  if (notFound) return <LinkNotValid />
  if (preview.isPending) return <Splash />
  if (preview.isError) {
    return (
      <InviteScreen icon={LinkIcon} title="Could not load the invite">
        <p className="text-muted-foreground">Check your connection, then try again.</p>
        <Button size="lg" onClick={() => void preview.refetch()}>
          Try again
        </Button>
      </InviteScreen>
    )
  }

  const { listTitle, invitedBy, sentTo, emailMatches } = preview.data

  if (!emailMatches) {
    return (
      <InviteScreen icon={UserX} tone="red" title="This invite is for another email">
        <p className="text-muted-foreground">
          {invitedBy} invited {sentTo} to <b className="font-bold text-foreground">{listTitle}</b>. Sign in with that
          email to accept it.
        </p>
        {/* After signing in again, GuestRoute sees the saved token and comes back here. */}
        <Button size="lg" onClick={() => void logout().catch(() => toast.error("Could not sign out. Please try again."))}>
          Sign out and switch account
        </Button>
        <GoHome />
      </InviteScreen>
    )
  }

  async function accept() {
    setFailed(false)
    try {
      const { listId } = await acceptLink.mutateAsync(token)
      clearPendingInvite()
      toast.success(`You joined ${listTitle}.`)
      void navigate(`/lists/${listId}`, { replace: true }) // Back must not return to a used invite
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) setGone(true)
      else if (error instanceof ApiError && error.status === 409) {
        // Already in the list (your own list, or accepted before). The invite is used up either way.
        clearPendingInvite()
        toast.info(`You are already in ${listTitle}.`)
        void navigate("/", { replace: true })
      } else setFailed(true)
    }
  }

  async function decline() {
    setFailed(false)
    try {
      await declineLink.mutateAsync(token)
      clearPendingInvite()
      toast.success("Invite declined.")
      void navigate("/", { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) setGone(true)
      else setFailed(true)
    }
  }

  const busy = acceptLink.isPending || declineLink.isPending

  return (
    <InviteScreen icon={UserPlus} title={`Join ${listTitle}`}>
      <p className="text-muted-foreground">
        {invitedBy} invited you to this shared list. You can tick items and add new ones.
      </p>
      {failed && <FormBanner tone="error">Something went wrong. Please try again.</FormBanner>}
      <div className="flex gap-2.5">
        <Button variant="outline" size="lg" className="flex-1" disabled={busy} onClick={() => void decline()}>
          {declineLink.isPending ? "Declining..." : "Decline"}
        </Button>
        <Button size="lg" className="flex-1" disabled={busy} onClick={() => void accept()}>
          {acceptLink.isPending ? "Joining..." : "Accept invite"}
        </Button>
      </div>
    </InviteScreen>
  )
}

function LinkNotValid() {
  return (
    <InviteScreen icon={LinkIcon} tone="red" title="This invite link does not work">
      <p className="text-muted-foreground">
        It may have been used already, cancelled, or it is older than 7 days. Ask the person who invited you for a
        new one.
      </p>
      <GoHome />
    </InviteScreen>
  )
}

function GoHome() {
  const navigate = useNavigate()
  return (
    <Button
      variant="outline"
      size="lg"
      onClick={() => {
        clearPendingInvite()
        void navigate("/", { replace: true })
      }}
    >
      Go to your lists
    </Button>
  )
}

type InviteScreenProps = {
  icon: typeof UserPlus
  tone?: "lavender" | "red"
  title: string
  children: ReactNode
}

function InviteScreen({ icon: Icon, tone = "lavender", title, children }: InviteScreenProps) {
  return (
    <AuthLayout>
      <span
        className={`inline-flex size-13 items-center justify-center rounded-xl ${tone === "red" ? "bg-destructive-soft text-destructive-text" : "bg-tile-lavender text-avatar-1"}`}
      >
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-3xl/tight font-extrabold wrap-anywhere">{title}</h1>
      {children}
    </AuthLayout>
  )
}
