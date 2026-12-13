"use client"

import { useEffect, useRef, useState } from "react"
import { copyText } from "@/lib/bio/export"
import { useI18n } from "@/lib/i18n"

export function useClipboard() {
  const { t } = useI18n()
  const [status, setStatus] = useState<{ id?: string; error?: boolean }>({})
  const request = useRef(0)

  useEffect(() => {
    if (!status.id && !status.error) return
    const timer = window.setTimeout(() => setStatus({}), 3000)
    return () => window.clearTimeout(timer)
  }, [status])

  const resetCopy = () => {
    request.current++
    setStatus({})
  }

  async function copy(text: string, id = "default") {
    const current = ++request.current
    try {
      await copyText(text)
      if (current === request.current) setStatus({ id })
    } catch {
      if (current === request.current) setStatus({ error: true })
    }
  }

  return {
    copy, resetCopy, copied: !!status.id, copiedId: status.id,
    notice: status.error ? t("common.copyFailed") : status.id ? t("common.copied") : "",
  }
}
