import { useRef, useState, type ReactNode, type RefObject } from "react"
import { Trash2, type LucideIcon } from "lucide-react"

import { FormBanner } from "@/components/FormBanner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

type DeleteDialogProps = {
  heading: string
  text: string
  confirmLabel: string
  pendingLabel?: string // on the button while it waits, "Deleting..." by default
  failedText?: string
  icon?: LucideIcon // in the red square, a bin by default
  onDelete: () => Promise<unknown> // rejects when deleting fails
  focusAfterDelete?: RefObject<HTMLElement | null> // the button that opened it is gone then
  children: ReactNode // the button that opens it
}

// Design: design/colorful-states.dc.html, "Delete Goa trip packing?" and "Remove Priya Nair?"
export function DeleteDialog({
  heading,
  text,
  confirmLabel,
  pendingLabel = "Deleting...",
  failedText = "Could not delete it. Please try again.",
  icon: Icon = Trash2,
  onDelete,
  focusAfterDelete,
  children,
}: DeleteDialogProps) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<"idle" | "deleting" | "failed">("idle")
  const deleting = useRef(false) // a ref: the row can disappear before a new state is rendered

  // Not AlertDialogAction: that closes at once, and then an error would have no place to show.
  async function handleDelete() {
    deleting.current = true
    setStatus("deleting")
    try {
      await onDelete()
      setOpen(false)
      setStatus("idle")
    } catch {
      deleting.current = false
      setStatus("failed")
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (status === "deleting") return // stay open, so an error is always seen
        setOpen(next)
        if (next) setStatus("idle")
      }}
    >
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (!deleting.current) return
          event.preventDefault()
          focusAfterDelete?.current?.focus({ preventScroll: true })
        }}
        className="block w-[calc(100%-2rem)] rounded-4xl bg-card p-7 text-sm/normal shadow-dialog ring-0 data-[size=default]:max-w-105 data-[size=default]:sm:max-w-105"
      >
        <span className="inline-flex size-13 items-center justify-center rounded-xl bg-destructive-soft text-destructive-text">
          <Icon aria-hidden="true" className="size-6" />
        </span>
        <AlertDialogTitle className="mt-4 mb-1.5 line-clamp-3 text-xl font-extrabold wrap-anywhere">
          {heading}
        </AlertDialogTitle>
        <AlertDialogDescription className="mb-5.5 wrap-anywhere">{text}</AlertDialogDescription>
        {status === "failed" && (
          <div className="mb-5.5">
            <FormBanner tone="error">{failedText}</FormBanner>
          </div>
        )}
        <div className="flex gap-2.5">
          <AlertDialogCancel className="flex-1" disabled={status === "deleting"}>
            Cancel
          </AlertDialogCancel>
          <Button
            variant="destructive"
            className="flex-1"
            disabled={status === "deleting"}
            onClick={() => void handleDelete()}
          >
            {status === "deleting" ? pendingLabel : confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
