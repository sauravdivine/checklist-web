import { useState, type SubmitEvent } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { AuthField } from "@/features/auth/AuthField"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { FormBanner } from "@/features/auth/FormBanner"
import { GoogleButton } from "@/features/auth/GoogleButton"

export function SignInPage() {
  const { justLoggedOut } = useAuth()

  // TODO(owner): add the setters, and state for email and password.
  const [error] = useState<string | null>(null)
  const [pending] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // without this the browser puts the password in the URL
    // TODO(owner): login() from useAuth(), then navigate("/", { replace: true }).
    // ApiError 401: "Email or password is wrong."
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
        justLoggedOut && <FormBanner tone="info">You have been signed out.</FormBanner>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {/* TODO(owner): value and onChange on both fields */}
        <AuthField label="Email" type="email" autoComplete="username" placeholder="you@example.com" required />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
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
