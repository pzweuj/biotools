"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Globe, Search } from "lucide-react"
import { ALL_TOOL_META, TOOL_CATEGORIES } from "@/lib/config/tools.meta"
import { useI18n } from "@/lib/i18n"
import { useRecentTools } from "@/hooks/use-recent-tools"
import { matchesTool } from "@/lib/tool-search"
import type { ToolMeta } from "@/types/tool"

interface ToolSidebarProps {
  selectedToolId: string
  children?: ReactNode
  onNavigate?: () => void
}

export function ToolSidebar({ selectedToolId, children, onNavigate }: ToolSidebarProps) {
  const { t, path } = useI18n()
  const recent = useRecentTools()
  const [search, setSearch] = useState("")
  const viewport = useRef<HTMLDivElement>(null)
  const searching = !!search.trim()

  useEffect(() => {
    const el = viewport.current
    if (!el || searching) return
    const key = "sidebar-scroll-position"
    try {
      el.scrollTop = Number(sessionStorage.getItem(key)) || 0
    } catch {}
    let last = el.scrollTop
    const remember = () => { last = el.scrollTop }
    el.addEventListener("scroll", remember, { passive: true })
    return () => {
      el.removeEventListener("scroll", remember)
      try { sessionStorage.setItem(key, String(last)) } catch {}
    }
  }, [searching])

  const link = (tool: ToolMeta) => (
    <Link key={tool.id} href={path("/tools/" + tool.id)} prefetch={false}
      onNavigate={onNavigate} aria-current={selectedToolId === tool.id ? "page" : undefined}
      title={t(tool.descriptionKey)}
      className="flex min-h-11 items-center justify-between gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground">
      {t(tool.nameKey)}
      {tool.executionMode !== "local" && <span className="flex items-center gap-1 whitespace-nowrap text-xs">
        <Globe size={13} />{t("nav.externalTool")}
      </span>}
    </Link>
  )

  const results = searching ? ALL_TOOL_META.filter((tool) => matchesTool(tool, search, t)) : []
  return (
    <nav aria-label={t("nav.subtitle")} className="flex h-full w-full flex-col border-r bg-sidebar text-sidebar-foreground md:w-72">
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">{t("nav.subtitle")}</h2>
          {children}
        </div>
        <label className="mt-3 flex items-center gap-2 rounded-md border bg-background px-3 focus-within:ring-2">
          <Search size={16} />
          <input type="search" value={search} placeholder={t("common.search")} aria-label={t("common.search")}
            onChange={(e) => setSearch(e.target.value)} className="h-11 min-w-0 flex-1 bg-transparent outline-none md:h-9 md:text-sm" />
        </label>
      </div>
      <div ref={viewport} className="sidebar-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3">
        {searching ? (
          <div>{results.length ? results.map(link) : <p role="status" className="p-4 text-sm">{t("tools.noResults")}</p>}</div>
        ) : (
          <>
            {recent.length > 0 && <div>
              <h3 className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">{t("nav.recentTools")}</h3>
              {recent.map(link)}
            </div>}
            {TOOL_CATEGORIES.map((category) => (
              <div key={category.id}>
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300">{t(category.nameKey)}</h3>
                {category.tools.map(link)}
              </div>
            ))}
          </>
        )}
      </div>
    </nav>
  )
}
