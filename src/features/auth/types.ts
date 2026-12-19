export type User = { id: string; email: string; name: string }

// "loading" lasts from app start until the first /auth/refresh answers.
export type AuthStatus = "loading" | "signed-in" | "signed-out"

export type LoginInput = { email: string; password: string }
export type RegisterInput = LoginInput & { name: string }

export type AuthContextValue = {
  user: User | null
  status: AuthStatus
  justLoggedOut: boolean // true after logout(), so sign in can say "You have been signed out."
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}
