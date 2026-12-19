import { useState, type ReactNode, type SubmitEvent } from "react"
import { ListChecks } from "lucide-react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field } from "@/components/Field"
import { FormBanner } from "@/components/FormBanner"
import { useCreateList } from "@/features/lists/queries"

// `children` is the button that opens it. Same shape as the log out dialog.
export function NewListDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="block max-w-[calc(100%-2rem)] rounded-4xl bg-card p-7 text-sm/normal shadow-dialog ring-0 sm:max-w-105"
      >
        {/* Only mounted while open, so it starts empty every time. */}
        <NewListForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function NewListForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState("")
  const [failed, setFailed] = useState(false)
  const createList = useCreateList()
  const navigate = useNavigate()

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || createList.isPending) return
    setFailed(false)
    createList.mutate(title.trim(), {
      onSuccess: (list) => {
        onCreated()
        navigate(`/lists/${list.id}`)
      },
      onError: () => setFailed(true),
    })
  }

  return (
    <form onSubmit={handleSubmit}>
      <span className="inline-flex size-13 items-center justify-center rounded-xl bg-tile-lavender text-avatar-1">
        <ListChecks aria-hidden="true" className="size-6" />
      </span>
      <DialogTitle className="mt-4 mb-1.5 text-xl/normal font-extrabold">New list</DialogTitle>
      <DialogDescription className="mb-5.5">Give it a name. You can add items next.</DialogDescription>
      <div className="mb-5.5 flex flex-col gap-3.5">
        {failed && <FormBanner tone="error">Could not create the list. Please try again.</FormBanner>}
        <Field
          label="Name"
          placeholder="Goa trip packing"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          autoComplete="off"
          required
        />
      </div>
      <div className="flex gap-2.5">
        <DialogClose asChild>
          <Button type="button" variant="outline" className="flex-1">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" className="flex-1" disabled={createList.isPending}>
          {createList.isPending ? "Creating..." : "Create list"}
        </Button>
      </div>
    </form>
  )
}
