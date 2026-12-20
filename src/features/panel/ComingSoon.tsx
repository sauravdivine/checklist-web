export function ComingSoon({ text }: { text: string }) {
  return (
    <>
      <span className="rounded-full bg-tile-lavender px-2.5 py-0.5 text-xs font-bold">Coming soon</span>
      <p className="text-muted-foreground">{text}</p>
    </>
  )
}
