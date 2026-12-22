import { Navigate } from "react-router"

import { Splash } from "@/components/Splash"
import { useAuth } from "@/features/auth/auth-context"
import { readPendingInvite } from "@/features/share/pending-invite"

// The backend sends the browser here after a Google sign-in, with the session cookie set.
// Google took the user out of the app, so router state is gone: a saved invite link is the only way back to it.
export function AuthCallback() {
  const { status } = useAuth()

  if (status === "loading") return <Splash />
  if (status === "signed-out") return <Navigate to="/sign-in?error=google" replace />
  return <Navigate to={readPendingInvite() ? "/invite" : "/"} replace />
}
