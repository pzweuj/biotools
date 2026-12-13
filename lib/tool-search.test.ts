import { describe, expect, it } from "vitest"
import { matchesTool, partitionTools } from "./tool-search"
import { ALL_TOOL_META, TOOL_IDS } from "./config/tools.meta"
import { zh } from "./i18n/locales/zh"
import { en } from "./i18n/locales/en"

describe("tool directory", () => {
  it("has unique, translated entries with declared execution modes", () => {
    expect(new Set(TOOL_IDS).size).toBe(37)
    for (const tool of ALL_TOOL_META) {
      for (const dict of [zh, en]) {
        const key = tool.nameKey.split(".")[1]
        expect(dict.tools[key as keyof typeof dict.tools]).toMatchObject({
          name: expect.any(String), description: expect.any(String),
        })
      }
    }
    for (const [mode, count] of [["local", 30], ["proxy", 3], ["external-link", 4]] as const) {
      expect(ALL_TOOL_META.filter((tool) => tool.executionMode === mode)).toHaveLength(count)
    }
  })

  it("keeps recent and starred tools searchable and de-duplicates the default groups", () => {
    const [a, b] = TOOL_IDS
    const favorites = [a]
    const history = [a, b]
    const groups = partitionTools(ALL_TOOL_META, " ", favorites, history)
    expect(groups.starred.map((tool) => tool.id)).toEqual([a])
    expect(groups.history.map((tool) => tool.id)).toEqual([b])
    expect(groups.others).toHaveLength(TOOL_IDS.length - 2)
    for (const id of [a, b]) {
      const filtered = ALL_TOOL_META.filter((tool) => matchesTool(tool, " " + id.toUpperCase(), () => ""))
      expect(partitionTools(filtered, id, favorites, history).others.map((tool) => tool.id)).toEqual([id])
    }
  })
})
