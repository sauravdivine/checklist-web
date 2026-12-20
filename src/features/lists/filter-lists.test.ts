import { describe, expect, it } from "vitest"

import { filterLists } from "@/features/lists/filter-lists"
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
