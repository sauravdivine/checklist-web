import type { ReactNode } from "react"
import { Check, Sparkles } from "lucide-react"

import { Logo } from "@/components/Logo"

// The white panel with the art on the left, shared by sign in and register.
// Design: design/colorful-login.dc.html
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-stage flex min-h-screen bg-stage p-4 text-sm/normal text-foreground md:p-8">
      <div className="flex w-full app-panel overflow-hidden rounded-panel bg-background shadow-panel">
        <AuthArt />
        <main className="flex min-w-0 flex-[1_1_440px] items-center justify-center p-6 md:p-12">
          <div className="flex w-full max-w-95 flex-col gap-4">{children}</div>
        </main>
      </div>
    </div>
  )
}

// Decoration only: hidden from screen readers, and on phones where it would push the form down.
function AuthArt() {
  return (
    <section
      aria-hidden="true"
      className="hidden min-w-0 flex-[1_1_480px] flex-col justify-between gap-8 bg-ink p-12 text-ink-foreground md:flex"
    >
      <Logo onDark />
      <div className="flex max-w-105 flex-col gap-3.5 text-foreground *:flex *:items-center *:gap-3 *:rounded-2xl *:px-4 *:py-3.5">
        <div className="bg-tile-yellow">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-success text-ink-foreground">
            <Check className="size-3.5" strokeWidth={3.2} />
          </span>
          <ArtText title="Book beach-side hotel" note="Done by Priya" />
          <ArtAvatar className="bg-avatar-2" initial="P" />
        </div>
        <div className="ml-7 bg-tile-blue">
          <span className="size-7 rounded-full border-2 border-check-border bg-background" />
          <ArtText title="Pack sunscreen and hats" note="Assigned to you" />
          <ArtAvatar className="bg-avatar-1" initial="Y" />
        </div>
        <div className="bg-tile-purple">
          <span className="inline-flex size-9 items-center justify-center rounded-md bg-ink text-ink-foreground">
            <Sparkles className="size-4.5" />
          </span>
          <ArtText title="Created Goa trip packing" note="6 items, shared with Priya" />
        </div>
      </div>
      <div className="max-w-105 text-[26px]/tight font-extrabold">
        Lists you share, <span className="text-primary">done together.</span>
      </div>
    </section>
  )
}

function ArtText({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex-1 font-bold">
      {title}
      <div className="text-xs font-medium">{note}</div>
    </div>
  )
}

function ArtAvatar({ className, initial }: { className: string; initial: string }) {
  return (
    <span
      className={`${className} inline-flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-bold text-ink-foreground`}
    >
      {initial}
    </span>
  )
}
