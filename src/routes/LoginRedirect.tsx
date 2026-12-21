import { Navigate, useLocation } from "react-router"

// The backend sends failed Google sign-ins to /login?error=google. Our page is /sign-in, so pass the query on.
export function LoginRedirect() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: "/sign-in", search }} replace />
}
