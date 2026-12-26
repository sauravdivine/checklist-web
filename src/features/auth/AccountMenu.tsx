import { useState } from "react"
import { Ellipsis, LogOut } from "lucide-react"
import { toast } from "sonner"

import { PersonAvatar } from "@/components/PersonAvatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/features/auth/auth-context"
import { LogOutDialog } from "@/features/auth/LogOutDialog"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useTheme, type Style } from "@/hooks/useTheme"

// Who is signed in, at the bottom of the side menu, with a menu to log out.
// rail: below 992px only the avatar shows, and it opens the menu (D72).
export function AccountMenu({ rail = false }: { rail?: boolean }) {
  const { user, logout } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const { style, setStyle } = useTheme()
  // In the rail the menu opens to the right of the avatar; below it, it would run off the left edge of the page.
  const opensRight = useMediaQuery("(max-width: 991.98px)") && rail

  async function handleLogOut() {
    try {
      await logout() // ProtectedRoute then sends the user to sign in
    } catch {
      toast.error("Could not log out. Please try again.")
    }
  }

  return (
    <div className={`flex items-center gap-2.5 py-2.5 pl-1.5 ${rail ? "max-lg:justify-center max-lg:pl-0" : ""}`}>
      <span className={rail ? "contents max-lg:hidden" : "contents"}>
        <PersonAvatar name={user?.name ?? ""} className="size-9 text-[17px]" />
      </span>
      <div className={`min-w-0 flex-1 ${rail ? "max-lg:hidden" : ""}`}>
        <div className="truncate font-bold">{user?.name}</div>
        <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {/* The same button in both looks: the avatar in the rail, the three dots next to the name. */}
          {rail && (
            <span className="hidden max-lg:contents">
              <PersonAvatar name={user?.name ?? ""} className="size-9 text-[17px]" />
            </span>
          )}
          <Ellipsis aria-hidden="true" className={`size-4.5 ${rail ? "max-lg:hidden" : ""}`} />
        </DropdownMenuTrigger>
        <DropdownMenuContent side={opensRight ? "right" : "bottom"} align="end" className="w-52 p-1.5 shadow-dialog">
          {/* Style works with both Light and Dark. The switch below the menu picks those. */}
          <DropdownMenuLabel className="px-3 text-xs text-muted-foreground">Style</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={style} onValueChange={(value) => setStyle(value as Style)}>
            <DropdownMenuRadioItem value="solid" className="min-h-11 cursor-pointer px-3 font-semibold">
              Solid
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="glass" className="min-h-11 cursor-pointer px-3 font-semibold">
              Frosted glass
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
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
