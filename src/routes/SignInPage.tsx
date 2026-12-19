import { useState, type SubmitEvent } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { authErrorMessage } from "@/features/auth/auth-error-message"
import { AuthField } from "@/features/auth/AuthField"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { FormBanner } from "@/features/auth/FormBanner"
import { GoogleButton } from "@/features/auth/GoogleButton"

export function SignInPage() {
  const { login, justLoggedOut } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // without this the browser puts the password in the URL
    setError(null)
    setPending(true)
    try {
      await login({ email, password }) // GuestRoute then moves the user to home
    } catch (error) {
      setError(authErrorMessage(error))
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl/tight font-extrabold">Welcome back</h1>
      <p className="text-muted-foreground">
        Sign in to see your lists. Lists that people shared with your email show up as soon as you are in.
      </p>
      {error ? (
        <FormBanner tone="error">{error}</FormBanner>
      ) : (
        justLoggedOut && !pending && <FormBanner tone="info">You have been signed out.</FormBanner>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <AuthField
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <GoogleButton />
      <p className="text-center text-[13px] text-muted-foreground">
        New here?{" "}
        <Link to="/register" className="font-bold text-orange-text hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
