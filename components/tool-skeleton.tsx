"use client"

import { useI18n } from "@/lib/i18n"

export function ToolSkeleton() {
  const { t } = useI18n()
  return (
    <div role="status" aria-busy="true" className="space-y-4 motion-safe:animate-pulse">
      <span className="sr-only">{t("common.loading")}</span>
      <div className="h-5 w-32 rounded bg-muted" />
      <div className="h-40 rounded-lg bg-muted" />
      <div className="h-11 w-36 rounded-md bg-muted" />
    </div>
  )
}
