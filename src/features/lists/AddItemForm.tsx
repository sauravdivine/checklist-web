import { useState, type SubmitEvent } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAddItem } from "@/features/lists/queries"

export function AddItemForm({ listId }: { listId: string }) {
  const [title, setTitle] = useState("")
  const addItem = useAddItem(listId)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || addItem.isPending) return
    addItem.mutate(title.trim(), {
      onSuccess: () => setTitle(""),
      onError: () => toast.error("Could not add the item. Please try again."), // the text stays in the field
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
      <Input
        aria-label="Add an item"
        placeholder="Add an item"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        readOnly={addItem.isPending} // not disabled, which would lose the focus
        maxLength={500}
        autoComplete="off"
        className="h-11.5 bg-background px-4.5 dark:bg-background"
      />
      <Button type="submit" disabled={addItem.isPending}>
        <Plus aria-hidden="true" />
        Add
      </Button>
    </form>
  )
}
