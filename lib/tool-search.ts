import type { ToolMeta } from "@/types/tool"

export function matchesTool(tool: ToolMeta, query: string, t: (key: string) => string) {
  const q = query.trim().toLowerCase()
  return !q || [tool.id, tool.category, t("categories." + tool.category), t(tool.nameKey), t(tool.descriptionKey)]
    .some((field) => field.toLowerCase().includes(q))
}

export function partitionTools(tools: ToolMeta[], search: string, favorites: string[], recent: string[]) {
  if (search.trim()) return { starred: [], history: [], others: tools }

  const pinned = new Set([...favorites, ...recent])
  return {
    starred: tools.filter((tool) => favorites.includes(tool.id)),
    history: recent.filter((id) => !favorites.includes(id))
      .map((id) => tools.find((tool) => tool.id === id))
      .filter((tool): tool is ToolMeta => !!tool),
    others: tools.filter((tool) => !pinned.has(tool.id)),
  }
}
