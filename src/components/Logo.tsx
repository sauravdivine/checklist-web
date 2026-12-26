import iconDark from "@/assets/logo-dark.svg"
import iconLight from "@/assets/logo-light.svg"
import wordDark from "@/assets/wordmark-dark.svg"
import wordLight from "@/assets/wordmark-light.svg"

// onDark: for a background that is dark in both themes, like the art panel on sign in.
// iconOnlyBelowLg: the mark without the word below 992px, for the icon-only side menu (D72).
export function Logo({ onDark = false, iconOnlyBelowLg = false }: { onDark?: boolean; iconOnlyBelowLg?: boolean }) {
  // The words sit in a box that only hides them: "contents" adds no box of its own, so the layout is unchanged.
  const words = iconOnlyBelowLg ? "contents max-lg:hidden" : "contents"
  return (
    <div role="img" aria-label="Checklist" className={`-ml-1 flex items-center gap-1.5 ${iconOnlyBelowLg ? "max-lg:ml-0" : ""}`}>
      {!onDark && <img src={iconLight} alt="" className="size-11 dark:hidden" />}
      <img src={iconDark} alt="" className={onDark ? "size-11" : "hidden size-11 dark:block"} />
      <span className={words}>
        {!onDark && <img src={wordLight} alt="" className="h-5 dark:hidden" />}
        <img src={wordDark} alt="" className={onDark ? "h-5" : "hidden h-5 dark:block"} />
      </span>
    </div>
  )
}
