import type { ReactNode } from "react"
import { I18nProvider, type Locale } from "@/lib/i18n"
import { zh } from "@/lib/i18n/locales/zh"
import { en } from "@/lib/i18n/locales/en"
import { PaletteTrigger } from "@/components/palette-trigger"

// Send the catalog and only the active tool's form strings across the client boundary.
export function Providers({ children, language, section }: {
  children: ReactNode
  language: Locale
  section?: string
}) {
  const dict = language === "zh" ? zh : en
  const full = new Set([section])
  if (section === "sequence-translation-orf") {
    full.add("sequence-translation")
    full.add("orf-finder")
  }
  const tools = Object.fromEntries(Object.entries(dict.tools).map(([key, entry]) => {
    if (typeof entry === "string" || full.has(key)) return [key, entry]
    if ("name" in entry && "description" in entry) return [key, { name: entry.name, description: entry.description }]
    return [key, {}]
  }))
  const messages = { nav: dict.nav, common: dict.common, categories: dict.categories, tools }
  return (
    <I18nProvider language={language} messages={messages}>
      {children}
      <PaletteTrigger />
    </I18nProvider>
  )
}
