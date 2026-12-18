import type { ReactNode } from "react"

import { AuthContext } from "@/features/auth/auth-context"
import type { AuthContextValue } from "@/features/auth/types"

// TODO(owner): replace this stub with the real auth state.
// - user and status with useState, status starts as "loading"
// - on start: POST /auth/refresh, then GET /auth/me. A 401 means "signed-out".
//   StrictMode runs the effect twice in dev, so it must share one refresh.
// - login and register: the response has { user, accessToken }
// - logout: POST /auth/logout, then drop the token and the user, and set justLoggedOut
//   (login and register set it back to false). If the request fails, let it throw:
//   the cookie still works, so the user is not really signed out.
const notWritten = () =>
  Promise.reject(new Error("Not written yet (src/features/auth/AuthProvider.tsx)"))

const stub: AuthContextValue = {
  user: null,
  status: "signed-out",
  justLoggedOut: false,
  login: notWritten,
  register: notWritten,
  logout: notWritten,
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext value={stub}>{children}</AuthContext>
}
