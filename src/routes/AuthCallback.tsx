import { Navigate } from "react-router"

import { Splash } from "@/components/Splash"
import { useAuth } from "@/features/auth/auth-context"

// The backend sends the browser here after a Google sign-in, with the session cookie set.
export function AuthCallback() {
  const { status } = useAuth()

  if (status === "loading") return <Splash />
  if (status === "signed-out") return <Navigate to="/sign-in?error=google" replace />
  return <Navigate to="/" replace />
}
