import { useSearchParams } from "react-router"

// The search text lives in the URL: "/?q=milk" (DECISIONS.md D53).
export function useListSearch() {
  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get("q") ?? ""

  // replace: typing must not add one browser history entry per letter.
  function setQuery(text: string) {
    setSearchParams(text ? { q: text } : {}, { replace: true })
  }

  return { query, searching: query.trim() !== "", setQuery }
}
