import type { ReactNode } from "react"
import { CircleAlert, Info } from "lucide-react"

// "info" is the design's "You have been signed out." banner, "error" is the same shape in red.
export function FormBanner({ tone, children }: { tone: "info" | "error"; children: ReactNode }) {
  const isError = tone === "error"
  const Icon = isError ? CircleAlert : Info

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-center gap-2.5 rounded-lg px-3.5 py-3 text-[13px] font-semibold ${isError ? "bg-destructive-soft" : "bg-tile-blue"}`}
    >
      <Icon aria-hidden="true" className="size-4.5 flex-none" />
      <div>{children}</div>
    </div>
  )
}
