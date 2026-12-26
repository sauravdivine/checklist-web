import { useState, type Ref, type SubmitEvent } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAddItem } from "@/features/lists/queries"
import type { Item } from "@/features/lists/types"

type AddItemFormProps = {
  listId: string
  inputRef?: Ref<HTMLInputElement> // "Add more items" puts the focus here
  autoFocus?: boolean // an empty list: the only thing to do is add an item
  onAdded?: (item: Item) => void // the list page scrolls to the new row once it is drawn
}

export function AddItemForm({ listId, inputRef, autoFocus, onAdded }: AddItemFormProps) {
  const [title, setTitle] = useState("")
  const addItem = useAddItem(listId)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || addItem.isPending) return
    addItem.mutate(title.trim(), {
      onSuccess: (item) => {
        setTitle("")
        onAdded?.(item)
      },
      onError: () => toast.error("Could not add the item. Please try again."), // the text stays in the field
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
      <Input
        ref={inputRef}
        aria-label="Add an item"
        placeholder="Add an item, like Book the hotel"
        autoFocus={autoFocus}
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
