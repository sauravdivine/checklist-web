import { useState } from "react"
import { Moon, Sun, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"

// Step 1 test page: checks the theme tokens, radius scale, Geist font and dark mode.
// Replaced by the sign in screen in step 2.

const tiles = [
  { name: "tile-yellow", className: "bg-tile-yellow" },
  { name: "tile-blue", className: "bg-tile-blue" },
  { name: "tile-lavender", className: "bg-tile-lavender" },
  { name: "tile-mint", className: "bg-tile-mint" },
  { name: "tile-purple", className: "bg-tile-purple" },
]

const avatars = ["bg-avatar-1", "bg-avatar-2", "bg-avatar-3", "bg-avatar-4"]

function App() {
  // Temporary toggle. The real useTheme hook (saved choice, system fallback) comes in step 3.
  const [dark, setDark] = useState(false)

  function toggleDark() {
    const next = !dark
    document.documentElement.classList.toggle("dark", next)
    setDark(next)
  }

  return (
    <div className="min-h-screen bg-stage p-8 text-sm/normal text-foreground">
      <main className="mx-auto flex max-w-4xl flex-col gap-8 rounded-panel bg-background p-10 shadow-xl">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">Theme check</h1>
            <p className="text-muted-foreground">Geist, weights 400 to 800, and the Colorful tokens.</p>
          </div>
          <Button variant="outline" size="icon" onClick={toggleDark} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
            {dark ? <Sun /> : <Moon />}
          </Button>
        </header>

        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Buttons</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => toast("Toast works")}>Sign in</Button>
            <Button size="lg" variant="outline">Continue with Google</Button>
            <Button>Log out</Button>
            <Button variant="outline">Cancel</Button>
            <Button variant="destructive"><Trash2 />Delete list</Button>
            <Button variant="link">Create an account</Button>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Tiles (rounded-3xl, 22 px)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {tiles.map((tile) => (
              <div key={tile.name} className={`${tile.className} rounded-3xl p-4 font-semibold`}>
                {tile.name}
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-3xl bg-brand-blue p-5 text-ink-foreground">
            <div className="text-base font-extrabold">Goa trip packing</div>
            <div className="opacity-90">brand-blue card</div>
          </div>
          <div className="rounded-3xl bg-ink p-5 text-ink-foreground">
            <div className="text-base font-extrabold">Groceries</div>
            <div className="opacity-90">ink card</div>
          </div>
          <div className="rounded-3xl bg-primary p-5 text-primary-foreground">
            <div className="text-base font-extrabold">Birthday party</div>
            <div>primary card, dark text</div>
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-6">
          <div className="flex -space-x-2">
            {avatars.map((bg, i) => (
              <span key={bg} className={`${bg} inline-flex size-8 items-center justify-center rounded-full border-2 border-background text-xs font-bold text-ink-foreground`}>
                {"YPRM"[i]}
              </span>
            ))}
          </div>
          <span className="font-bold text-orange-text">orange-text</span>
          <span className="font-bold text-destructive-text">destructive-text</span>
          <span className="font-bold text-success">success</span>
          <span className="rounded-md bg-destructive-soft px-3 py-1 font-semibold text-destructive-text">destructive-soft</span>
          <span className="rounded-md bg-muted px-3 py-1 font-semibold">muted</span>
        </section>
      </main>
      <Toaster theme={dark ? "dark" : "light"} />
    </div>
  )
}

export default App
