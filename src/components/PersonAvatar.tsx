const COLOURS = ["bg-avatar-1", "bg-avatar-2", "bg-avatar-3", "bg-avatar-4"]

// Hidden from screen readers: the name is always written next to it. `className` sets the size.
export function PersonAvatar({ name, colour = 0, className }: { name: string; colour?: number; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${COLOURS[colour]} ${className} inline-flex flex-none items-center justify-center rounded-full font-bold text-ink-foreground`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
