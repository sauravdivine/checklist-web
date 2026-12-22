import { describe, expect, it } from "vitest"

import { filterByChip, filterLists, sharedWithMe } from "@/features/lists/filter-lists"
import type { ListSummary } from "@/features/lists/types"

const lists = ["Milk run", "Weekend trip", "Oat milk"].map((title) => ({ id: title, title }) as ListSummary)

describe("filterLists", () => {
  it.each([
    ["milk", ["Milk run", "Oat milk"]],
    ["  MILK ", ["Milk run", "Oat milk"]],
    ["end tr", ["Weekend trip"]],
    ["xyz", []],
    ["", ["Milk run", "Weekend trip", "Oat milk"]],
    ["   ", ["Milk run", "Weekend trip", "Oat milk"]],
  ])("search %j finds %j", (query, titles) => {
    expect(filterLists(lists, query).map((list) => list.title)).toEqual(titles)
  })

  it("does not change the lists it gets", () => {
    const before = [...lists]
    filterLists(lists, "milk")
    expect(lists).toEqual(before)
  })
})

describe("filterByChip and sharedWithMe", () => {
  const mixed = [
    { id: "a", title: "Only mine", ownerId: "me", memberCount: 1 },
    { id: "b", title: "From Priya", ownerId: "priya", memberCount: 2 },
    { id: "c", title: "Mine, shared", ownerId: "me", memberCount: 3 },
  ] as ListSummary[]

  it.each([
    ["all", ["Only mine", "From Priya", "Mine, shared"]],
    ["mine", ["Only mine", "Mine, shared"]],
    ["shared", ["From Priya", "Mine, shared"]], // both ways
  ] as const)("chip %s keeps %j, in the same order", (chip, titles) => {
    expect(filterByChip(mixed, chip, "me").map((list) => list.title)).toEqual(titles)
  })

  it("Shared with me keeps only lists someone else owns", () => {
    expect(sharedWithMe(mixed, "me").map((list) => list.title)).toEqual(["From Priya"])
  })

  it("does not change the lists it gets", () => {
    const before = [...mixed]
    filterByChip(mixed, "mine", "me")
    sharedWithMe(mixed, "me")
    expect(mixed).toEqual(before)
  })
})
