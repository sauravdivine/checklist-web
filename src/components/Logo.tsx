import iconDark from "@/assets/logo-dark.svg"
import iconLight from "@/assets/logo-light.svg"
import wordDark from "@/assets/wordmark-dark.svg"
import wordLight from "@/assets/wordmark-light.svg"

// onDark: for a background that is dark in both themes, like the art panel on sign in.
export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <div role="img" aria-label="Checklist" className="-ml-1 flex items-center gap-1.5">
      {!onDark && (
        <>
          <img src={iconLight} alt="" className="size-11 dark:hidden" />
          <img src={wordLight} alt="" className="h-5 dark:hidden" />
        </>
      )}
      <img src={iconDark} alt="" className={onDark ? "size-11" : "hidden size-11 dark:block"} />
      <img src={wordDark} alt="" className={onDark ? "h-5" : "hidden h-5 dark:block"} />
    </div>
  )
}
