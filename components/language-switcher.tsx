"use client"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

export function LanguageSwitcher() {
  const { locale, switchLocale } = useI18n()

  return (
    <div className="flex items-center gap-1 bg-muted rounded-md p-1">
      <Button
        variant={locale === "zh" ? "default" : "ghost"}
        size="sm"
        aria-pressed={locale === "zh"} onClick={() => switchLocale("zh")}
        className="h-10 min-w-10 px-1 text-xs sm:h-8"
      >
        中文
      </Button>
      <Button
        variant={locale === "en" ? "default" : "ghost"}
        size="sm"
        aria-pressed={locale === "en"} onClick={() => switchLocale("en")}
        className="h-10 min-w-10 px-1 text-xs sm:h-8"
      >
        EN
      </Button>
    </div>
  )
}
