import { useState, type Ref } from "react"
import { Search } from "lucide-react"
import { createSearchParams, useMatch, useNavigate } from "react-router"

import { useListSearch } from "@/features/lists/useListSearch"

// On home the rows filter while typing. On a list page, Enter goes to home with the results.
export function SearchBox({ inputRef }: { inputRef: Ref<HTMLInputElement> }) {
  const onHome = useMatch("/") !== null
  const navigate = useNavigate()
  const { query, setQuery } = useListSearch()
  const [draft, setDraft] = useState("") // the text on a list page, before Enter

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (onHome || !draft.trim()) return
    void navigate({ pathname: "/", search: createSearchParams({ q: draft }).toString() })
    setDraft("")
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex h-11 min-w-0 max-w-105 flex-1 items-center gap-2.5 rounded-full border px-4.5 text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
    >
      <Search aria-hidden="true" className="size-4.5 flex-none" />
      <input
        ref={inputRef}
        type="search"
        aria-label="Search lists"
        placeholder="Find a list"
        value={onHome ? query : draft}
        onChange={(event) => (onHome ? setQuery : setDraft)(event.target.value)}
        className="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground max-md:text-base"
      />
    </form>
  )
}
