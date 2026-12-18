import { useState, type SubmitEvent } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { AuthField } from "@/features/auth/AuthField"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { FormBanner } from "@/features/auth/FormBanner"
import { GoogleButton } from "@/features/auth/GoogleButton"

export function RegisterPage() {
  // TODO(owner): add the setters, and state for name, email and password.
  const [error] = useState<string | null>(null)
  const [pending] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // without this the browser puts the password in the URL
    // TODO(owner): register() from useAuth(), then navigate("/", { replace: true }).
    // ApiError 409: "An account with this email already exists." 400: show the server's messages.
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl/tight font-extrabold">Create your account</h1>
      <p className="text-muted-foreground">
        Lists that people shared with your email show up as soon as you are in.
      </p>
      {error && <FormBanner tone="error">{error}</FormBanner>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {/* TODO(owner): value and onChange on all three fields */}
        <AuthField label="Name" autoComplete="name" placeholder="Your name" maxLength={50} required />
        <AuthField
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          maxLength={254}
          required
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Choose a password"
          hint="At least 8 characters"
          minLength={8}
          maxLength={128}
          required
        />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <GoogleButton />
      <p className="text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link to="/sign-in" className="font-bold text-orange-text hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
