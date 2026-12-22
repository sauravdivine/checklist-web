import { useSearchParams } from "react-router"

// The search text lives in the URL: "/?q=milk" (DECISIONS.md D53).
export function useListSearch() {
  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get("q") ?? ""

  // replace: typing must not add one browser history entry per letter.
  // It changes only `q`, so the chip (?show=shared) stays while typing.
  function setQuery(text: string) {
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        if (text) next.set("q", text)
        else next.delete("q")
        return next
      },
      { replace: true },
    )
  }

  return { query, searching: query.trim() !== "", setQuery }
}
