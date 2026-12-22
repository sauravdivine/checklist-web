import { useSearchParams } from "react-router"

import type { ListChip } from "@/features/lists/filter-lists"

// The chip lives in the URL like the search text: "/?show=mine", "/?show=shared", nothing for All.
// Anything else (missing, or typed by hand) counts as All.
export function useListFilter() {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get("show")
  const chip: ListChip = value === "mine" || value === "shared" ? value : "all"

  // Changes only `show`, so the search text (?q=) stays. Not `replace`: each chip click is a step that
  // Back can undo. Typing uses `replace`, because it would add one step per letter.
  function setChip(next: ListChip) {
    setSearchParams((params) => {
      const copy = new URLSearchParams(params)
      if (next === "all") copy.delete("show")
      else copy.set("show", next)
      return copy
    })
  }

  return { chip, setChip }
}
