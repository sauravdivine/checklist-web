import { useState } from "react"
import { LogOut, Moon, Sun } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/features/auth/auth-context"
import { LogOutDialog } from "@/features/auth/LogOutDialog"
import { useTheme } from "@/hooks/useTheme"

const ITEM = "min-h-11 cursor-pointer gap-2.5 px-3 font-semibold"

export function AccountMenu() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [confirming, setConfirming] = useState(false)

  async function handleLogOut() {
    try {
      await logout() // ProtectedRoute then sends the user to sign in
    } catch {
      toast.error("Could not log out. Please try again.")
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-full bg-avatar-1 text-[21px] font-bold text-ink-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {user?.name.charAt(0).toUpperCase()}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 p-1.5 shadow-dialog">
          <DropdownMenuLabel className="px-3 py-2">
            <div className="truncate text-sm font-bold text-foreground">{user?.name}</div>
            <div className="truncate">{user?.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className={ITEM} onSelect={toggleTheme}>
            {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} onSelect={() => setConfirming(true)}>
            <LogOut aria-hidden="true" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <LogOutDialog open={confirming} onOpenChange={setConfirming} onConfirm={handleLogOut} />
    </>
  )
}
