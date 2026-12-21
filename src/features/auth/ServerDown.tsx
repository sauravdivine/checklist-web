import { RefreshCw, WifiOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AuthLayout } from "@/features/auth/AuthLayout"

// App start when the server did not answer, or answered with an error that is not 401.
// We do not know yet whether the user is signed in, so neither sign in nor home would be honest.
// Not in the design: it uses the sign in layout and the icon square of the dialogs (DECISIONS.md O11).
export function ServerDown({ onRetry }: { onRetry: () => void }) {
  return (
    <AuthLayout>
      <span className="inline-flex size-13 items-center justify-center rounded-xl bg-destructive-soft text-destructive-text">
        <WifiOff aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-3xl/tight font-extrabold">Could not reach the server</h1>
      <p className="text-muted-foreground">
        Your lists are safe. Check your connection, then try again. If you were signed in, you still are.
      </p>
      <Button size="lg" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        Try again
      </Button>
    </AuthLayout>
  )
}
