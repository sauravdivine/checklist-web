import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Restyled to the Colorful design (design/colorful-login.dc.html, colorful-states.dc.html):
// orange primary with dark text, 2px ink outline, solid red destructive.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-bold whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Orange, text stays dark ink in both themes.
        default:
          "bg-primary font-extrabold text-primary-foreground hover:bg-primary/90",
        // 2px ink border (light lavender in dark mode).
        outline:
          "border-2 border-outline-border bg-background text-foreground hover:bg-muted aria-expanded:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Solid red, white text (delete list, remove person).
        destructive:
          "bg-destructive font-extrabold text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/30",
        // Orange text on white fails contrast, so links use orange-text.
        link: "text-orange-text underline-offset-4 hover:underline",
      },
      size: {
        // 46px: dialog buttons, header buttons.
        default:
          "h-11.5 gap-2 px-4.5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        // 32px: toast actions (Undo, Retry).
        xs: "h-8 gap-1 rounded-sm px-3.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        // 34px: small outline buttons.
        sm: "h-8.5 gap-1.5 rounded-md px-3.5 [&_svg:not([class*='size-'])]:size-3.5",
        // 52px: sign in submit, Continue with Google.
        lg: "h-13 gap-2.5 rounded-xl px-6 text-[15px] font-extrabold",
        // 48px square: send, open assistant.
        icon: "size-12",
        "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-14 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
