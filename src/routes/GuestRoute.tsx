import { Navigate, Outlet } from "react-router"

import { useAuth } from "@/features/auth/auth-context"

// For sign in and register: the opposite of ProtectedRoute. Also moves the user home after a successful login.
export function GuestRoute() {
  const { status } = useAuth()

  if (status === "loading") return <div className="min-h-screen bg-stage" />
  if (status === "signed-in") return <Navigate to="/" replace />
  return <Outlet />
}
