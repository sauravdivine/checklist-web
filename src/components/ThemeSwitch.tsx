import { Moon, Sun } from "lucide-react"
import { RadioGroup } from "radix-ui"

import { useTheme } from "@/hooks/useTheme"

const OPTION =
  "inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=checked]:bg-background data-[state=checked]:shadow-sm dark:data-[state=checked]:bg-ink"

// Radix gives the radio behaviour: one tab stop, arrow keys to switch.
// rail: below 992px the two options stack, icons only; their names stay for screen readers (D72).
export function ThemeSwitch({ rail = false }: { rail?: boolean }) {
  const label = rail ? "max-lg:sr-only" : undefined
  const { theme, toggleTheme } = useTheme()

  return (
    // Only called when the value really changes, so toggling is always right.
    <RadioGroup.Root
      aria-label="Theme"
      value={theme}
      onValueChange={toggleTheme}
      className={`flex gap-1 rounded-lg bg-muted p-1 ${rail ? "max-lg:flex-col" : ""}`}
    >
      <RadioGroup.Item value="light" className={OPTION}>
        <Sun aria-hidden="true" className="size-4" />
        <span className={label}>Light</span>
      </RadioGroup.Item>
      <RadioGroup.Item value="dark" className={OPTION}>
        <Moon aria-hidden="true" className="size-4" />
        <span className={label}>Dark</span>
      </RadioGroup.Item>
    </RadioGroup.Root>
  )
}
