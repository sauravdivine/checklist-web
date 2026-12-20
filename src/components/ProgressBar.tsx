type ProgressBarProps = { done: number; total: number; fill?: string; track?: string; className?: string }

export function ProgressBar({ done, total, fill = "bg-track-fill", track = "bg-track", className = "h-1.5" }: ProgressBarProps) {
  const percent = total === 0 ? 0 : (done / total) * 100
  return (
    // Hidden from screen readers: "2 of 6" is always written next to it.
    <span aria-hidden="true" className={`block w-full overflow-hidden rounded-full ${track} ${className}`}>
      <span className={`block h-full rounded-full ${fill}`} style={{ width: `${percent}%` }} />
    </span>
  )
}
