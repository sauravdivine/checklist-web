import { Button } from "@/components/ui/button"

// "or" divider and the Google button. Disabled until the backend has Google login (BACKLOG.md B1).
export function GoogleButton() {
  return (
    <>
      <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </div>
      <Button variant="outline" size="lg" disabled>
        <span
          aria-hidden="true"
          className="inline-flex size-5.5 items-center justify-center rounded-full bg-ink text-xs font-extrabold text-ink-foreground"
        >
          G
        </span>
        Continue with Google
      </Button>
    </>
  )
}
