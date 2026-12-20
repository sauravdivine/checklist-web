import loaderDark from "@/assets/loader-dark.svg"
import loaderLight from "@/assets/loader-light.svg"
import logoDark from "@/assets/logo-dark.svg"
import logoLight from "@/assets/logo-light.svg"

// App start, while we check the session. The logo waits 300ms, so it never flashes on a fast start.
// The animation is inside the SVG, so people who prefer less motion get the still logo instead.
export function Splash() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center bg-stage app-stage">
      <div className="animate-in delay-300 fill-mode-both fade-in-0 *:size-24">
        <picture className="block dark:hidden">
          <source srcSet={logoLight} media="(prefers-reduced-motion: reduce)" />
          <img src={loaderLight} alt="" className="size-full" />
        </picture>
        <picture className="hidden dark:block">
          <source srcSet={logoDark} media="(prefers-reduced-motion: reduce)" />
          <img src={loaderDark} alt="" className="size-full" />
        </picture>
      </div>
    </div>
  )
}
