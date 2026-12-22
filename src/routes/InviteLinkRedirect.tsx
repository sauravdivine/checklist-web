import { Navigate, useParams } from "react-router"

import { savePendingInvite } from "@/features/share/pending-invite"

// /invite/<token>, the link from the email or WhatsApp. Outside the route guards: the token must be saved
// BEFORE anything sends a signed-out user to sign in.
// Then "/invite" with `replace`: the token leaves the address bar AND this history entry, so Back,
// a shared computer or a screenshot cannot show it.
// Saving during render is fine here: it does the same thing every time it runs (StrictMode runs it twice).
export function InviteLinkRedirect() {
  const { token } = useParams()
  if (token) savePendingInvite(token)
  return <Navigate to="/invite" replace />
}
