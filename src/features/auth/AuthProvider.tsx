import { useEffect, useState, type ReactNode } from "react"

import { AuthContext } from "@/features/auth/auth-context"
import type { AuthContextValue, LoginInput, RegisterInput, User } from "@/features/auth/types"
import { api, refreshSession, setAccessToken, setOnSessionExpired } from "@/lib/api"

type AuthState = Pick<AuthContextValue, "user" | "status" | "justLoggedOut">
type AuthResponse = { user: User; accessToken: string }

const LOADING: AuthState = { user: null, status: "loading", justLoggedOut: false }
const SIGNED_OUT: AuthState = { user: null, status: "signed-out", justLoggedOut: false }

function signedIn(user: User): AuthState {
  return { user, status: "signed-in", justLoggedOut: false }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(LOADING)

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
      } catch {
        if (!ignore) setState(SIGNED_OUT)
      }
    }

    void restoreSession()
    return () => {
      ignore = true
    }
  }, [])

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

  return <AuthContext value={{ ...state, login, register, logout }}>{children}</AuthContext>
}
