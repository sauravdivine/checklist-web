import { expect, it } from "vitest"

import { formatDay } from "@/lib/format-day"

const now = new Date(2026, 11, 20, 0, 30) // Sunday, just after midnight

it.each([
  [new Date(2026, 11, 20, 0, 10), "today"],
  [new Date(2026, 11, 19, 23, 50), "yesterday"], // only 40 minutes ago, but another day
  [new Date(2026, 11, 14, 9), "Mon"],
  [new Date(2026, 11, 13, 9), "Dec 13"], // a week ago, "Sun" could mean today
  [new Date(2025, 11, 12, 9), "Dec 12, 2025"],
  [new Date(2026, 11, 20, 0, 31), "today"], // the server clock is a bit ahead
])("formats %s as %s", (date, expected) => {
  expect(formatDay(date.toISOString(), now)).toBe(expected)
})
