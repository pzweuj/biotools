import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ALL_TOOL_META, TOOL_IDS } from "@/lib/config/tools.meta"
import { ToolView } from "@/components/tool-view"
import { Providers } from "@/components/providers"
import { zh } from "@/lib/i18n/locales/zh"
import { en } from "@/lib/i18n/locales/en"
import type { Locale } from "@/lib/i18n"

export type RouteProps = { params: Promise<{ toolId: string }> }

export function toolParams() {
  return TOOL_IDS.map((toolId) => ({ toolId }))
}

function getTool(id: string) {
  const meta = ALL_TOOL_META.find((tool) => tool.id === id)
  if (!meta) notFound()
  return { meta, section: meta.nameKey.split(".")[1] }
}

export async function toolMetadata({ params }: RouteProps, language: Locale): Promise<Metadata> {
  const { toolId } = await params
  const { section } = getTool(toolId)
  function text(dict: typeof zh.tools | typeof en.tools) {
    const entry: unknown = dict[section as keyof typeof dict]
    if (!entry || typeof entry !== "object" || !("name" in entry) || !("description" in entry)) {
      throw new Error("Missing tool metadata for " + toolId)
    }
    return { name: String(entry.name), description: String(entry.description) }
  }
  const cn = text(zh.tools)
  const english = text(en.tools)
  const title = language === "en" ? english.name : cn.name === english.name ? cn.name : cn.name + "（" + english.name + "）"
  const description = language === "en" ? english.description : cn.description
  const route = "/tools/" + toolId
  const canonical = language === "en" ? "/en" + route : route
  return {
    title,
    description,
    alternates: { canonical, languages: { "zh-CN": route, en: "/en" + route } },
    openGraph: {
      title, description, url: canonical, type: "website", siteName: "BioTools",
      locale: language === "en" ? "en_US" : "zh_CN",
      images: [{ url: "/og-default.png", width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og-default.png"] },
  }
}

export async function renderTool({ params }: RouteProps, language: Locale) {
  const { toolId } = await params
  const { section } = getTool(toolId)
  return (
    <Providers language={language} section={section}>
      <ToolView toolId={toolId} />
    </Providers>
  )
}
