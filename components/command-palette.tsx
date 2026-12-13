"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { useI18n } from "@/lib/i18n"
import { ALL_TOOL_META } from "@/lib/config/tools.meta"
import { matchesTool, partitionTools } from "@/lib/tool-search"
import { loadRecentToolIds } from "@/lib/recent-tools"
import { Search, Star, Globe, X } from "lucide-react"

const FAVORITES_KEY = "biotools:favorites"

function loadFavorites(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]")
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : []
  } catch {
    return []
  }
}

function toggleFavorite(id: string) {
  const current = loadFavorites()
  const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current]
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
  } catch {}
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t, locale, path } = useI18n()
  const router = useRouter()
  const [favorites, setFavorites] = useState(loadFavorites)
  const [recent] = useState(loadRecentToolIds)
  const [search, setSearch] = useState("")
  const results = ALL_TOOL_META.filter((tool) => matchesTool(tool, search, t))
  const { starred, history, others } = partitionTools(results, search, favorites, recent)
  const zh = locale === "zh"
  const groups = [
    { name: zh ? "收藏" : "Favorites", tools: starred },
    { name: t("nav.recentTools"), tools: history },
    { name: search.trim() ? (zh ? "结果" : "Results") : (zh ? "全部工具" : "All tools"), tools: others },
  ]

  return (
    <Command.Dialog open shouldFilter={false} onOpenChange={(open) => { if (!open) onClose() }}
      label={t("common.search")}
      className="fixed inset-0 z-[100] flex items-start justify-center p-2 pt-[8dvh] sm:pt-[15dvh]">
      <div className="fixed inset-0 bg-black/40" aria-hidden="true" onClick={onClose} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl border bg-card shadow-lg">
        <div className="flex items-center gap-2 border-b px-3">
          <Search size={18} />
          <Command.Input value={search} onValueChange={setSearch} autoFocus
            placeholder={zh ? "搜索工具…" : "Search tools…"}
            className="h-12 min-w-0 flex-1 bg-transparent outline-none" />
          <button className="nav-control" aria-label={t("common.cancel")} onClick={onClose}><X size={18} /></button>
        </div>
        <Command.List className="max-h-[min(60dvh,28rem)] overflow-y-auto p-2">
          <Command.Empty className="p-6 text-center text-sm">{t("tools.noResults")}</Command.Empty>
          {groups.map(({ name, tools }) => tools.length > 0 && (
            <Command.Group key={name} heading={name} className="[&_[cmdk-group-heading]]:p-2 [&_[cmdk-group-heading]]:text-xs">
              {tools.map((tool) => {
                const selected = favorites.includes(tool.id)
                const Icon = tool.icon
                return (
                  <Command.Item key={tool.id} value={tool.id}
                    onSelect={() => { onClose(); router.push(path("/tools/" + tool.id)) }}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-2 text-sm aria-selected:bg-muted">
                    <Icon className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1">{t(tool.nameKey)}</span>
                    {tool.executionMode !== "local" && <Globe size={14} />}
                    <button className="nav-control" aria-pressed={selected}
                      aria-label={(zh ? "收藏 " : "Favorite ") + t(tool.nameKey)}
                      onKeyDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation()
                        toggleFavorite(tool.id)
                        setFavorites(loadFavorites())
                      }}>
                      <Star size={16} fill={selected ? "currentColor" : "none"} />
                    </button>
                  </Command.Item>
                )
              })}
            </Command.Group>
          ))}
        </Command.List>
        <div className="hidden border-t p-3 text-xs text-muted-foreground sm:block">
          {zh ? "↑↓ 导航　 ↵ 打开　 Esc 关闭" : "↑↓ Navigate　 ↵ Open　 Esc Close"}
        </div>
      </div>
    </Command.Dialog>
  )
}
