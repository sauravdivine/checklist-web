import { LogOut } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

// Design: design/colorful-states.dc.html, "Log out?"
export function LogOutDialog({ onConfirm }: { onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <LogOut aria-hidden="true" />
          Log out
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="block w-[calc(100%-2rem)] rounded-4xl bg-card p-7 text-sm/normal shadow-dialog ring-0 data-[size=default]:max-w-105 data-[size=default]:sm:max-w-105">
        <span className="inline-flex size-13 items-center justify-center rounded-xl bg-tile-lavender text-avatar-1">
          <LogOut aria-hidden="true" className="size-6" />
        </span>
        <AlertDialogTitle className="mt-4 mb-1.5 text-xl font-extrabold">Log out?</AlertDialogTitle>
        <AlertDialogDescription className="mb-5.5">
          You will need to sign in again to see your lists.
        </AlertDialogDescription>
        <div className="flex gap-2.5">
          <AlertDialogCancel className="flex-1">Cancel</AlertDialogCancel>
          <AlertDialogAction className="flex-1" onClick={onConfirm}>
            Log out
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
