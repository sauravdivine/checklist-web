import { useState } from "react"
import { Copy } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// A one-time invite link with a Copy button, in the People tab and on the assistant's share card.
// The backend keeps only a hash of the link, so wherever this shows, it is the only time it can be seen.
export function CopyLinkField({ email, link }: { email: string; link: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      toast.error("Could not copy. Select the link and copy it yourself.")
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        readOnly
        aria-label={`Invite link for ${email}`}
        value={link}
        onFocus={(event) => event.target.select()}
        className="h-10 bg-background dark:bg-background"
      />
      <Button variant="outline" size="sm" onClick={() => void copy()} className="h-10">
        <Copy aria-hidden="true" />
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  )
}
