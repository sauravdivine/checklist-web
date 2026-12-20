export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading the list" className="flex animate-pulse flex-col gap-3 *:bg-muted">
      <div className="h-29 rounded-card" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-15 rounded-xl" />
      ))}
    </div>
  )
}
