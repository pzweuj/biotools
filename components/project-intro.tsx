"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Search, X } from "lucide-react"
import { useRecentTools } from "@/hooks/use-recent-tools"
import { useI18n } from "@/lib/i18n"
import { ALL_TOOL_META, TOOL_CATEGORIES } from "@/lib/config/tools.meta"
import { matchesTool } from "@/lib/tool-search"
import { APP_VERSION } from "@/lib/config/version"
import type { ToolMeta } from "@/types/tool"

const featured = ["sequence-stats", "base-complement", "tm-calculator", "sequence-format-converter"]
const shortcuts = ALL_TOOL_META.filter((tool) => featured.includes(tool.id))

export function ProjectIntro() {
  const { t, locale, path } = useI18n()
  const zh = locale === "zh"
  const [search, setSearch] = useState("")
  const recent = useRecentTools()
  const query = search.trim()
  const results = ALL_TOOL_META.filter((tool) => matchesTool(tool, query, t))
  const placeholder = zh ? "搜索工具、功能或关键词" : "Search tools or keywords"

  const card = (tool: ToolMeta) => {
    const Icon = tool.icon
    return (
      <Link key={tool.id} href={path("/tools/" + tool.id)} prefetch={false}
        className="group flex items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/50 hover:bg-muted/50">
        <Icon className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-5">{t(tool.nameKey)}</h3>
          <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-muted-foreground">{t(tool.descriptionKey)}</p>
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
      </Link>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-9 sm:py-14 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
        BioTools &nbsp;/&nbsp; {ALL_TOOL_META.length} {zh ? "款工具" : "tools"}
      </p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-5xl">
        {zh ? "生物信息学工具库" : "Bioinformatics tools"}
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {zh ? "本地工具在浏览器中运行。联网工具会在提交前说明数据去向。" :
          "Local tools run in your browser. Online tools explain where data goes before submission."}
      </p>
      <div className="mt-6 flex items-center gap-3 rounded-lg border border-foreground/30 px-4 focus-within:ring-2">
        <Search size={20} className="text-muted-foreground" />
        <input type="text" value={search} onChange={(event) => setSearch(event.target.value)}
          aria-label={placeholder} placeholder={placeholder} className="h-13 min-w-0 flex-1 bg-transparent outline-none" />
        {search && <button className="nav-control" onClick={() => setSearch("")} aria-label={t("common.clear")}><X size={18} /></button>}
      </div>
      {query ? (
        <section className="mt-9">
          <h2 role="status" className="mb-4 font-medium">{results.length ? t("common.search") + " · " + results.length : t("tools.noResults")}</h2>
          <div className="grid gap-3 lg:grid-cols-2">{results.map(card)}</div>
        </section>
      ) : (
        <>
          {recent.length > 0 && <section className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <h2 className="mr-1 text-muted-foreground">{t("nav.recentTools")}</h2>
            {recent.map((tool) => <Link key={tool.id} href={path("/tools/" + tool.id)} prefetch={false}
              className="rounded-full border px-3 py-2 hover:bg-muted">{t(tool.nameKey)}</Link>)}
          </section>}
          <section className="mt-9">
            <h2 className="mb-4 text-lg font-semibold">{zh ? "常用工具" : "Quick access"}</h2>
            <div className="grid gap-3 lg:grid-cols-2">{shortcuts.map(card)}</div>
          </section>
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">{zh ? "按分类浏览" : "Browse by category"}</h2>
            {TOOL_CATEGORIES.map((category) => (
              <div key={category.id} className="grid gap-3 border-t py-5 xl:grid-cols-[11rem_1fr]">
                <h3 className="flex items-baseline gap-2 py-2 text-sm font-medium">
                  {t(category.nameKey)} <span className="font-mono text-xs text-muted-foreground">{category.tools.length}</span>
                </h3>
                <div className="grid gap-x-4 lg:grid-cols-2">
                  {category.tools.map((tool) => (
                    <Link key={tool.id} href={path("/tools/" + tool.id)} prefetch={false}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted">
                      {t(tool.nameKey)}
                      {tool.executionMode !== "local" && <span className="shrink-0 text-xs text-muted-foreground">{t("nav.externalTool")}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      <footer className="mt-10 flex items-center gap-5 border-t pt-6 text-sm text-muted-foreground">
        <a href="/privacy.html" className="hover:underline">{zh ? "隐私政策" : "Privacy"}</a>
        <a href="https://github.com/pzweuj/biotools" className="hover:underline">GitHub</a>
        <span className="ml-auto font-mono text-xs">v{APP_VERSION}</span>
      </footer>
    </div>
  )
}
