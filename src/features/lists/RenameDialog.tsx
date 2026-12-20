import { useState, type ReactNode, type SubmitEvent } from "react"
import { Pencil } from "lucide-react"

import { Field } from "@/components/Field"
import { FormBanner } from "@/components/FormBanner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

type RenameFormProps = {
  what: "list" | "item"
  title: string
  onSave: (title: string) => Promise<unknown> // rejects when saving fails
}

// One dialog for lists and items. `children` is the button that opens it. Same shape as "New list".
export function RenameDialog({ children, ...form }: RenameFormProps & { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    // While saving it stays open, so an error is always seen.
    <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="block max-w-[calc(100%-2rem)] rounded-4xl bg-card p-7 text-sm/normal shadow-dialog ring-0 sm:max-w-105"
      >
        {/* Only mounted while open, so it starts with the current name every time. */}
        <RenameForm {...form} saving={saving} setSaving={setSaving} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

type RenameFormState = { saving: boolean; setSaving: (saving: boolean) => void; onClose: () => void }

function RenameForm({ what, title, onSave, saving, setSaving, onClose }: RenameFormProps & RenameFormState) {
  const [text, setText] = useState(title)
  const [failed, setFailed] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = text.trim()
    if (!next || saving) return
    if (next === title) return onClose()
    setFailed(false)
    setSaving(true)
    try {
      await onSave(next)
      onClose()
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <span className="inline-flex size-13 items-center justify-center rounded-xl bg-tile-lavender text-avatar-1">
        <Pencil aria-hidden="true" className="size-6" />
      </span>
      <DialogTitle className="mt-4 mb-1.5 text-xl/normal font-extrabold">Rename {what}</DialogTitle>
      <DialogDescription className="mb-5.5">Give this {what} a new name.</DialogDescription>
      <div className="mb-5.5 flex flex-col gap-3.5">
        {failed && <FormBanner tone="error">Could not save the name. Please try again.</FormBanner>}
        <Field
          label="Name"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onFocus={(event) => event.target.select()}
          maxLength={what === "list" ? 200 : 500}
          autoComplete="off"
          required
        />
      </div>
      <div className="flex gap-2.5">
        <DialogClose asChild>
          <Button type="button" variant="outline" className="flex-1" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" className="flex-1" disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  )
}
