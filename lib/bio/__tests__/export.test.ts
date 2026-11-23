import { describe, expect, it } from "vitest"
import { toDelimited } from "../export"
import { analyzeSequenceStats, sequenceStatsTableRows } from "../sequence-stats"

describe("spreadsheet exports", () => {
  it("writes potentially interpreted strings as text while retaining numeric values", () => {
    expect(toDelimited([{ "@header": "=text", number: -2, label: "  +text" }])).toBe(
      "'@header,number,label\n'=text,-2,'  +text",
    )
    expect(toDelimited([{ name: 'a"b' }], "\t")).toBe('name\n"a""b"')
  })

  it("keeps pasted TSV cells on one line and neutralizes control-prefixed text", () => {
    expect(toDelimited([{ name: "\t=label\nnext", score: 0 }], "\t", { clipboard: true })).toBe(
      "name\tscore\n' =label next\t0",
    )
  })

  it("exports flat sequence statistics and keeps ambiguous bases in the denominator", () => {
    const { results, inputError } = analyzeSequenceStats(">sample\nACGTNR\n>invalid\n.")
    expect(inputError).toContain("invalid")
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ length: 6, gcContent: 33.3, atContent: 33.3 })
    const rows = sequenceStatsTableRows(results)
    expect(rows[0]).toMatchObject({ A_count: 1, other_count: 1, AC_count: 1, T_percent: 16.7, repeats: "[]" })
    expect(toDelimited(rows)).not.toContain("[object Object]")
  })
})
