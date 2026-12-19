import { Navigate, Outlet } from "react-router"

import { useAuth } from "@/features/auth/auth-context"

// Only decides what to show. The backend checks the token on every request, so that is the real protection.
export function ProtectedRoute() {
  const { status } = useAuth()

  if (status === "loading") return <div className="min-h-screen bg-stage" />
  if (status === "signed-out") return <Navigate to="/sign-in" replace />
  return <Outlet />
}
