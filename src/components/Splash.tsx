import loader from "@/assets/logo-loader.svg"

// App start, while we check the session. The logo waits 300ms, so it never flashes on a fast start.
export function Splash() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center bg-stage">
      <img src={loader} alt="" className="size-16 animate-in delay-300 fill-mode-both fade-in-0" />
    </div>
  )
}
