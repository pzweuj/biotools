"use client"

import { useI18n } from "@/lib/i18n"
import { ToolPageHeader, ToolPageTitle, ToolPageDescription } from "./tool-page"
import type { Tool } from "@/types/tool"

export function ToolDisplay({ tool }: { tool: Tool }) {
  const { t, locale } = useI18n()
  const zh = locale === "zh"
  const modes = zh
    ? { local: "本地计算", proxy: "联网查询", "external-link": "打开外站" }
    : { local: "Local computation", proxy: "Online query", "external-link": "External website" }
  const ToolComponent = tool.component
  const Icon = tool.icon
  return (
    <div className="tool-display min-h-full px-4 py-7 sm:px-7 sm:py-10 lg:px-10">
      <div className="mx-auto w-full max-w-[92rem]">
        <ToolPageHeader>
          <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Icon className="size-5 text-foreground" />
            <span>{t("categories." + tool.category)}</span>
            <span className="rounded border px-2 py-1 font-medium text-foreground">{modes[tool.executionMode]}</span>
            <a className="underline underline-offset-4" href="/privacy.html" target="_blank" rel="noopener noreferrer">
              {zh ? "隐私政策" : "Privacy"}
            </a>
          </div>
          <ToolPageTitle>{t(tool.nameKey)}</ToolPageTitle>
          <ToolPageDescription>{t(tool.descriptionKey)}</ToolPageDescription>
        </ToolPageHeader>
        <ToolComponent />
      </div>
    </div>
  )
}
