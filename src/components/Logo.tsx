import iconDark from "@/assets/logo-dark.svg"
import iconLight from "@/assets/logo-light.svg"
import wordDark from "@/assets/wordmark-B-dark.svg"
import wordLight from "@/assets/wordmark-B-light.svg"

// onDark: for a background that is dark in both themes, like the art panel on sign in.
export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <div role="img" aria-label="Checklist" className="flex items-center gap-2">
      {!onDark && (
        <>
          <img src={iconLight} alt="" className="size-8 dark:hidden" />
          <img src={wordLight} alt="" className="h-6 dark:hidden" />
        </>
      )}
      <img src={iconDark} alt="" className={onDark ? "size-8" : "hidden size-8 dark:block"} />
      <img src={wordDark} alt="" className={onDark ? "h-6" : "hidden h-6 dark:block"} />
    </div>
  )
}
