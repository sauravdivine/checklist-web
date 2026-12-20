export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading the list" className="flex animate-pulse flex-col gap-3 *:bg-muted">
      <div className="h-11 w-48 rounded-lg" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 rounded-2xl" />
      ))}
    </div>
  )
}
