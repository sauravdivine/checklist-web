import { toast } from "sonner"

import { Logo } from "@/components/Logo"
import { useAuth } from "@/features/auth/auth-context"
import { LogOutDialog } from "@/features/auth/LogOutDialog"

// Simple home page. The full layout from design/Colorful.dc.html replaces it in the next step.
export function HomePage() {
  const { user, logout } = useAuth()

  async function handleLogOut() {
    try {
      await logout() // ProtectedRoute then sends the user to sign in
    } catch {
      toast.error("Could not log out. Please try again.")
    }
  }

  return (
    <div className="flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:p-8">
      <main className="flex w-full flex-col gap-8 rounded-panel bg-background p-6 shadow-panel md:p-8">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <LogOutDialog onConfirm={handleLogOut} />
        </header>
        <h1 className="text-3xl/tight">
          <span className="block font-semibold">Hello {user?.name ?? "there"}!</span>
          <span className="block font-extrabold text-orange-text">Your lists today</span>
        </h1>
      </main>
    </div>
  )
}
