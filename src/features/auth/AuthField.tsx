import { useId, useState, type ComponentProps } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type AuthFieldProps = Omit<ComponentProps<typeof Input>, "id"> & { label: string; hint?: string }

// Label, 50px input and an optional hint. type="password" also gets the Show button.
// Every other prop (value, onChange, name...) goes straight to the <input>.
export function AuthField({ label, hint, type = "text", ...props }: AuthFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === "password"

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] leading-normal font-bold">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && visible ? "text" : type}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`h-12.5 bg-background px-4 dark:bg-background ${isPassword ? "pr-17.5" : ""}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
            className="absolute top-2 right-2 h-8.5 cursor-pointer rounded-sm bg-muted px-3 text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
