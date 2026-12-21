import { Button } from "@/components/ui/button"

// "or" divider and the Google button. Design: design/colorful-login.dc.html
// A plain link, not fetch: the browser has to leave the app for Google's own page.
// The backend sends it back to /auth/callback, or to /login?error=google when it fails.
const GOOGLE_URL = `${import.meta.env.VITE_API_URL}/auth/google`
export function GoogleButton() {
  return (
    <>
      <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </div>
      <Button variant="outline" size="lg" asChild>
        <a href={GOOGLE_URL}>
          <span
            aria-hidden="true"
            className="inline-flex size-5.5 items-center justify-center rounded-full bg-ink text-xs font-extrabold text-ink-foreground"
          >
            G
          </span>
          Continue with Google
        </a>
      </Button>
    </>
  )
}
