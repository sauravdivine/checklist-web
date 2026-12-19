import { Navigate, Outlet } from "react-router"

import { Splash } from "@/components/Splash"
import { useAuth } from "@/features/auth/auth-context"

// For sign in and register: the opposite of ProtectedRoute. Also moves the user home after a successful login.
export function GuestRoute() {
  const { status } = useAuth()

  if (status === "loading") return <Splash />
  if (status === "signed-in") return <Navigate to="/" replace />
  return <Outlet />
}
