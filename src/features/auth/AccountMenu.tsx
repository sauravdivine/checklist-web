import { useState } from "react"
import { Ellipsis, LogOut } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/features/auth/auth-context"
import { LogOutDialog } from "@/features/auth/LogOutDialog"

// Who is signed in, at the bottom of the side menu, with a menu to log out.
export function AccountMenu() {
  const { user, logout } = useAuth()
  const [confirming, setConfirming] = useState(false)

  async function handleLogOut() {
    try {
      await logout() // ProtectedRoute then sends the user to sign in
    } catch {
      toast.error("Could not log out. Please try again.")
    }
  }

  return (
    <div className="flex items-center gap-2.5 py-2.5 pl-1.5">
      <span
        aria-hidden="true"
        className="inline-flex size-9 flex-none items-center justify-center rounded-full bg-avatar-1 text-[17px] font-bold text-ink-foreground"
      >
        {user?.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{user?.name}</div>
        <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Ellipsis aria-hidden="true" className="size-4.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44 p-1.5 shadow-dialog">
          <DropdownMenuItem
            className="min-h-11 cursor-pointer gap-2.5 px-3 font-semibold"
            onSelect={() => setConfirming(true)}
          >
            <LogOut aria-hidden="true" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <LogOutDialog open={confirming} onOpenChange={setConfirming} onConfirm={handleLogOut} />
    </div>
  )
}
