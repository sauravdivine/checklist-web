import { useEffect, useState, type ReactNode } from "react"

import { AuthContext } from "@/features/auth/auth-context"
import { ServerDown } from "@/features/auth/ServerDown"
import type { AuthContextValue, LoginInput, RegisterInput, User } from "@/features/auth/types"
import { api, ApiError, refreshSession, setAccessToken, setOnSessionExpired } from "@/lib/api"

type AuthState = Pick<AuthContextValue, "user" | "status" | "justLoggedOut">
type AuthResponse = { user: User; accessToken: string }

const LOADING: AuthState = { user: null, status: "loading", justLoggedOut: false }
const SIGNED_OUT: AuthState = { user: null, status: "signed-out", justLoggedOut: false }
const UNREACHABLE: AuthState = { user: null, status: "unreachable", justLoggedOut: false }

function signedIn(user: User): AuthState {
  return { user, status: "signed-in", justLoggedOut: false }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(LOADING)
  // Each "Try again" adds one. The app start effect depends on it, so it runs again.
  const [attempt, setAttempt] = useState(0)

  // api.ts calls this when a refresh answers 401: the session is over.
  useEffect(() => {
    setOnSessionExpired(() => setState(SIGNED_OUT))
    return () => setOnSessionExpired(null)
  }, [])

  // App start: the cookie may still hold a session from the last visit.
  useEffect(() => {
    let ignore = false

    async function restoreSession() {
      try {
        await refreshSession()
        const user = await api<User>("/auth/me")
        if (!ignore) setState(signedIn(user))
      } catch (error) {
        if (ignore) return
        // Only a 401 means "no valid session". A network error (TypeError) or a 5xx tells us nothing,
        // and sending the user to sign in would ask a signed-in person for their password.
        const noSession = error instanceof ApiError && error.status === 401
        setState(noSession ? SIGNED_OUT : UNREACHABLE)
      }
    }

    void restoreSession()
    return () => {
      ignore = true
    }
  }, [attempt])

  function retry() {
    setState(LOADING) // the splash shows while it tries
    setAttempt((n) => n + 1)
  }

  async function login(input: LoginInput) {
    const { user, accessToken } = await api<AuthResponse>("/auth/login", { method: "POST", body: input })
    setAccessToken(accessToken)
    setState(signedIn(user))
  }

  async function register(input: RegisterInput) {
    const { user, accessToken } = await api<AuthResponse>("/auth/register", { method: "POST", body: input })
    setAccessToken(accessToken)
    setState(signedIn(user))
  }

  // If the request fails, this throws and the user stays signed in: the cookie still works.
  async function logout() {
    await api<void>("/auth/logout", { method: "POST" })
    setAccessToken(null)
    setState({ ...SIGNED_OUT, justLoggedOut: true })
  }

  // Shown here and not in the routes: it replaces the whole app, whatever the address is.
  return (
    <AuthContext value={{ ...state, login, register, logout, retry }}>
      {state.status === "unreachable" ? <ServerDown onRetry={retry} /> : children}
    </AuthContext>
  )
}
