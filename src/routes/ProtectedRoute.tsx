import { Navigate, Outlet, useLocation } from "react-router"

import { Splash } from "@/components/Splash"
import { useAuth } from "@/features/auth/auth-context"

// Only decides what to show. The backend checks the token on every request, so that is the real protection.
export function ProtectedRoute() {
  const { status, justLoggedOut } = useAuth()
  const location = useLocation()

  if (status === "loading") return <Splash />
  if (status === "signed-out") {
    // Remember the page that was asked for, so sign in can come back to it (GuestRoute reads it).
    // Not after a logout: the user chose to leave, so the next sign in starts at home.
    const state = justLoggedOut ? undefined : { from: location }
    return <Navigate to="/sign-in" replace state={state} />
  }
  return <Outlet />
}
