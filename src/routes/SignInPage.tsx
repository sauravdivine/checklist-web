import { useState, type SubmitEvent } from "react"
import { Link, useSearchParams } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { authErrorMessage } from "@/features/auth/auth-error-message"
import { Field } from "@/components/Field"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { FormBanner } from "@/components/FormBanner"
import { GoogleButton } from "@/features/auth/GoogleButton"
import { readPendingInvite } from "@/features/share/pending-invite"

export function SignInPage() {
  const { login, justLoggedOut } = useAuth()
  // The backend sends a failed Google sign-in here with ?error=google, and gives no reason on purpose.
  const [searchParams] = useSearchParams()
  const googleFailed = searchParams.get("error") === "google"
  const [hasInvite] = useState(() => readPendingInvite() !== null) // someone opened an invite link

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
      ) : googleFailed && !pending ? (
        <FormBanner tone="error">Google sign-in failed. Please try again.</FormBanner>
      ) : hasInvite && !pending ? (
        <FormBanner tone="info">Sign in with the email the invite was sent to. The invite opens next.</FormBanner>
      ) : (
        justLoggedOut && !pending && <FormBanner tone="info">You have been signed out.</FormBanner>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <Field
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Field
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
