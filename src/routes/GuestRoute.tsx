import { Navigate, Outlet, useLocation, type Location } from "react-router"

import { Splash } from "@/components/Splash"
import { useAuth } from "@/features/auth/auth-context"
import { readPendingInvite } from "@/features/share/pending-invite"

// Router state is not typed, and an old history entry may hold anything, so check its shape.
function pageAskedFor(state: unknown): Location | null {
  if (typeof state !== "object" || state === null || !("from" in state)) return null
  const from = state.from as Partial<Location> | null
  return typeof from?.pathname === "string" ? (from as Location) : null
}

// For sign in and register: the opposite of ProtectedRoute. Also moves the user on after a successful login:
// back to the page ProtectedRoute sent them away from, else to a saved invite link, else home.
// The saved invite covers what router state cannot: Register (the link does not carry the state) and Google.
export function GuestRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <Splash />
  if (status === "signed-in") {
    const next = pageAskedFor(location.state) ?? (readPendingInvite() ? "/invite" : "/")
    return <Navigate to={next} replace />
  }
  return <Outlet />
}
