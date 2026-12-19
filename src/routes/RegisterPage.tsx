import { useState, type SubmitEvent } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import { authErrorMessage } from "@/features/auth/auth-error-message"
import { AuthField } from "@/features/auth/AuthField"
import { AuthLayout } from "@/features/auth/AuthLayout"
import { FormBanner } from "@/features/auth/FormBanner"
import { GoogleButton } from "@/features/auth/GoogleButton"

export function RegisterPage() {
  const { register } = useAuth()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault() // without this the browser puts the password in the URL
    setError(null)
    setPending(true)
    try {
      await register({ name, email, password }) // GuestRoute then moves the user to home
    } catch (error) {
      setError(authErrorMessage(error))
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl/tight font-extrabold">Create your account</h1>
      <p className="text-muted-foreground">
        Lists that people shared with your email show up as soon as you are in.
      </p>
      {error && <FormBanner tone="error">{error}</FormBanner>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <AuthField
          label="Name"
          autoComplete="name"
          placeholder="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
          required
        />
        <AuthField
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={254}
          required
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="Choose a password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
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
