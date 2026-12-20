// "today", "yesterday", "Mon" for the last week, then "Dec 12", and "Dec 12, 2025" for another year.
export function formatDay(iso: string, now = new Date()) {
  const date = new Date(iso)
  const startOfDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
  // Rounded: a day is 23 or 25 hours long when the clocks change.
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)

  if (daysAgo <= 0) return "today"
  if (daysAgo === 1) return "yesterday"
  if (daysAgo < 7) return date.toLocaleDateString("en-US", { weekday: "short" })
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  })
}
