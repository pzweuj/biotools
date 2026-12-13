"use client"

import { useEffect, useState } from "react"
import { ALL_TOOL_META } from "@/lib/config/tools.meta"
import { loadRecentToolIds, RECENT_TOOLS_STORAGE_KEY, RECENT_TOOLS_UPDATED_EVENT } from "@/lib/recent-tools"

export function useRecentTools() {
  const [recent, setRecent] = useState<string[]>([])
  useEffect(() => {
    const refresh = () => setRecent(loadRecentToolIds())
    const storage = (event: StorageEvent) => {
      if (!event.key || event.key === RECENT_TOOLS_STORAGE_KEY) refresh()
    }
    refresh()
    window.addEventListener(RECENT_TOOLS_UPDATED_EVENT, refresh)
    window.addEventListener("storage", storage)
    return () => {
      window.removeEventListener(RECENT_TOOLS_UPDATED_EVENT, refresh)
      window.removeEventListener("storage", storage)
    }
  }, [])
  return recent.slice(0, 5).flatMap((id) => ALL_TOOL_META.filter((tool) => tool.id === id))
}
