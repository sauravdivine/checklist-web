import { Navigate } from "react-router"

import { Button } from "@/components/ui/button"
import { ListSkeleton } from "@/features/lists/ListSkeleton"
import { NewListDialog } from "@/features/lists/NewListDialog"
import { useLists } from "@/features/lists/queries"

// The home URL "/": opens the newest list, or invites the user to create the first one.
export function NewestList() {
  const { data: lists, isPending } = useLists()

  if (isPending) return <ListSkeleton />
  if (!lists) return null // ListCards already shows the error
  if (lists.length > 0) return <Navigate to={`/lists/${lists[0].id}`} replace />

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">No lists yet. Create your first one.</p>
      <NewListDialog>
        <Button>Create a list</Button>
      </NewListDialog>
    </div>
  )
}
