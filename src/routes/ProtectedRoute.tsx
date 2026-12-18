import { Outlet } from "react-router"

// TODO(owner): use `status` from useAuth().
// - "loading": the plain grey stage, <div className="min-h-screen bg-stage" />
// - "signed-out": <Navigate to="/sign-in" replace />
// - "signed-in": <Outlet />
// For now it lets everyone through, so the home page can be seen.
export function ProtectedRoute() {
  return <Outlet />
}
